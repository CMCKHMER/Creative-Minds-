import { Fragment, useEffect, useState } from 'react';
import { ArrowUpRight, BarChart3, BookOpen, CheckCircle2, Check, ChevronDown, ChevronUp, ClipboardList, Clock3, GraduationCap, KeyRound, Layers3, Link2, Lock, PenLine, Printer, Share2, Sparkles, Trophy } from 'lucide-react';
import { KID_GRADE_RESOURCES, type KidGradeMaterial } from '../data/kidGradeResources';
import { READER_WORKBOOKS, type ReaderWorkbookMeta } from '../data/readerWorkbooks';
import { getProjectId, getValidIdToken, restoreSession } from '../lib/firebaseAuth';
import { useSignedInSession } from '../hooks/useSignedInSession';
import { requestAuth } from '../lib/authPrompt';
import { hasActiveAccount } from '../lib/gameAccess';
import { isSchoolDomainEmail } from '../lib/userProfile';
import { KidHomeworkScores } from './KidHomeworkScores';
import { KidMyHomeworkScore } from './KidMyHomeworkScore';
import { Reveal } from './Reveal';

// Every online-homework share state lives in Firestore under biweekly_tests —
// public read, teacher-only write (same collection the bi-weekly test shells
// use, so NO rules change). EACH homework carries its OWN share doc
// (hw-kid11-u14-hw1|2|3 for Doctor Fish, hw-kid11-u13-hw1|2|3,
// hw-kid11-u15-hw1|2|3), and so does the Units 12–13 Secure Quiz
// (hw-kid11-u12-13-quiz, kind 'Review test' — it MUST be polled too, see
// shareDocIds below): the teacher assigns one homework at a time, and
// homeworks marked hideUntilShared stay completely invisible to students —
// row and worksheet content — until their doc flips to shared:true. Until a
// doc is read (or while it stays locked) students see no homework rows at
// all for these units.
const FS_BASE = `https://firestore.googleapis.com/v1/projects/${getProjectId()}/databases/(default)/documents`;

type HomeworkShareStatus = 'pending' | 'locked' | 'open';

/** Why the share switch failed — each kind gets its own recovery copy so a
 *  signed-in teacher is never told to "sign in" when the real problem is an
 *  expired mirror, an unverified email, or a rules denial. */
type ToggleErrorKind = 'signed-out' | 'expired' | 'unverified' | 'forbidden' | 'network';

export interface KidGradeHubProps {
  /** Opens the teacher sign-in modal — wired to the Sign-in action the
   *  share-switch error shows when there is genuinely no session. */
  onOpenAuth?: () => void;
}

const KID_12_TEACHER_FOLDER_URL = 'https://drive.google.com/drive/folders/1-r7mtVF8AabgZ4a_zUXJjYTlvbhQEyzr';

export const GRADE_BOOK_NAMES: Record<number, string> = {
  6: 'Reading Future Connect 2',
  7: 'Reading Future Change 1',
  8: 'Reading Future Change 3',
  9: 'Reading Future Create 1',
  10: 'Reading Future Create 2',
  11: 'Reading Future Create 3',
  12: 'Reading Future Create 3',
};

// AI-generated card artwork (public/images) for the grades that have live
// materials — same decorative treatment as the Quick Launch cards: image
// behind the card at low opacity with a dark veil so text stays readable.
// Planned grades intentionally have no artwork (nothing to showcase yet).
export const GRADE_CARD_IMAGES: Record<number, string> = {
  6: './images/card-kid6-connect2.jpg',
  7: './images/card-kid7-change1.jpg',
  11: './images/card-kid11-create3.jpg',
};

export function KidGradeHub({ onOpenAuth }: KidGradeHubProps) {
  const availableResourceCount = KID_GRADE_RESOURCES.reduce((sum, grade) => sum + grade.materials.length, 0);
  const availableGradeCount = KID_GRADE_RESOURCES.filter((grade) => grade.status === 'available' && grade.materials.length > 0).length;
  const [copiedId, setCopiedId] = useState<string | null>(null);
  // Share state per homework doc — the card polls them all (public read),
  // so a homework the teacher shares WHILE someone is looking appears by
  // itself: re-check every 20s + on tab focus. No reload.
  const [shareStatus, setShareStatus] = useState<Record<string, HomeworkShareStatus>>({});
  // ACCOUNT RULE: worksheet links need a free CMC account (the worksheet
  // pages gate themselves too, but asking here keeps the visitor in-app).
  const session = useSignedInSession();
  const canOpen = hasActiveAccount(session);
  const [isTeacher, setIsTeacher] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [toggleError, setToggleError] = useState<ToggleErrorKind | null>(null);
  const [toggleErrEmail, setToggleErrEmail] = useState('');
  const [toggleErrFor, setToggleErrFor] = useState<string | null>(null);
  // Homework fold (owner request: "add a more button so the card does not
  // get too long" — a dedicated homework page was weighed and passed on:
  // the fold keeps students on the page with zero duplicated gate logic).
  // Per grade so the cards fold independently of each other.
  const [hwExpanded, setHwExpanded] = useState<Record<number, boolean>>({});
  // Teacher-only score sheet of one homework (owner report: "I need to get
  // their completion score because the live leaderboards don't show it").
  // The submissions were stored all along, but no screen listed them per
  // homework — the ticker and the games board only show "N drills · X% avg".
  const [scoresFor, setScoresFor] = useState<{ material: KidGradeMaterial; grade: number } | null>(null);
  // STUDENT-ONLY (owner request 16 Nov 2026): "students should be able to see
  // their score on the homework kid section". The teacher's sheet above shows
  // the whole class; this one shows a signed-in student their OWN line and
  // nothing else. Same row, different audience.
  const [myScoreFor, setMyScoreFor] = useState<{ material: KidGradeMaterial; grade: number } | null>(null);
  const [readerScoresFor, setReaderScoresFor] = useState<ReaderWorkbookMeta | null>(null);
  const [readerMyScoreFor, setReaderMyScoreFor] = useState<ReaderWorkbookMeta | null>(null);

  async function shareReaderWorkbook(reader: ReaderWorkbookMeta) {
    const url = `${window.location.origin}${window.location.pathname}${reader.workbookHref}`;
    const text = `${reader.gradeLabel} Classic Reader — ${reader.title} (PDF + auto-graded workbook)`;
    if (navigator.share) {
      try { await navigator.share({ title: `${reader.gradeLabel} · ${reader.title}`, text, url }); return; } catch { /* cancelled */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(reader.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      window.open(url, '_blank', 'noopener');
    }
  }

  // All share docs across the grade cards (deduped) — EVERY material that
  // carries a shareDoc, not just 'Online homework'. The Units 12–13 Secure
  // Quiz is kind 'Review test' with shareDoc hw-kid11-u12-13-quiz; filtering
  // by kind excluded it, so its status stayed 'pending' forever: the Share
  // button rendered permanently disabled and clicking it did nothing, even
  // though the teacher could still open the quiz through the teacher
  // bypass ("will let me open it, won't let me share it").
  const shareDocIds = Array.from(new Set(
    KID_GRADE_RESOURCES.flatMap((grade) => grade.materials)
      .filter((material) => material.shareDoc)
      .map((material) => material.shareDoc as string),
  ));

  // Share state. The share docs are publicly readable, so every visitor sees
  // the homework appear the moment the teacher opens it — and because the
  // card re-checks every 20s (plus on tab focus), a homework that is shared
  // WHILE someone is looking at the page unlocks by itself. No reload. Each
  // doc settles INDEPENDENTLY — one slow/failed read must never hold the
  // other homeworks' state hostage.
  useEffect(() => {
    let alive = true;
    const load = () => {
      shareDocIds.forEach((docId) => {
        fetch(`${FS_BASE}/biweekly_tests/${docId}`)
          .then((r) => (r.ok ? r.json() : null))
          .then((doc) => {
            if (!alive) return;
            setShareStatus((prev) => ({ ...prev, [docId]: doc?.fields?.shared?.booleanValue === true ? 'open' : 'locked' }));
          })
          .catch(() => {
            // Fail closed on the FIRST read (a blip must not open the
            // homework); afterwards keep the last known state so a transient
            // network error never re-locks an open homework row.
            if (alive) setShareStatus((prev) => (prev[docId] ? prev : { ...prev, [docId]: 'locked' }));
          });
      });
    };
    load();
    const timer = window.setInterval(load, 20000);
    const onVisible = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      alive = false;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Role detection — same localStorage heuristic as RoleGate /
  // teacher-gate.js, but ALSO re-synced on `cmc-auth-changed` (fired by
  // every sign-in/out/refresh path). Without this, a teacher who signs in
  // after the page mounted never sees the share switch and the card keeps
  // claiming the homework is locked — the exact "it asks me to sign in
  // when I am already signed in" report this fixes.
  useEffect(() => {
    const sync = () => {
      try {
        const token = localStorage.getItem('cmc-student-token');
        const role = localStorage.getItem('cmc-student-role');
        const email = (localStorage.getItem('cmc-student-email') || '').toLowerCase();
        const uid = localStorage.getItem('cmc-student-uid') || '';
        setIsTeacher(!!token && (role === 'teacher' || isSchoolDomainEmail(email) || uid === '5iLvnjzmV8QY7WFZhyTq6PIgcI63'));
      } catch { setIsTeacher(false); }
    };
    sync();
    window.addEventListener('cmc-auth-changed', sync);
    return () => window.removeEventListener('cmc-auth-changed', sync);
  }, []);

  // Teacher-only: open/close ONE homework for the class. PATCH (upsert) the
  // homework's own share doc under the teacher's token — rules:
  // biweekly_tests write requires a verified teacher. getValidIdToken() now
  // recovers by itself (refresh → live SDK session), so a signed-in teacher
  // with a stale mirror goes through without any user action. When it still
  // fails, the error is CLASSIFIED so the message names the real problem
  // instead of blanket-asking an already-signed-in teacher to "sign in".
  async function toggleHomeworkShare(material: KidGradeMaterial) {
    const docId = material.shareDoc;
    if (!docId || toggling || (shareStatus[docId] ?? 'pending') === 'pending') return;
    setToggling(true);
    setToggleError(null);
    setToggleErrFor(null);
    const nextOpen = shareStatus[docId] !== 'open';
    try {
      // Snapshot the session BEFORE getValidIdToken — that call may legally
      // recover via the SDK or clear an unverified mirror, and the
      // classification has to describe the world the user is in.
      const session = restoreSession();
      if (!session) { setToggleError('signed-out'); setToggleErrFor(material.id); return; }
      const token = await getValidIdToken({ keepSessionOnUnverified: true });
      if (!token) {
        setToggleErrEmail(session.email || '');
        setToggleError(session.emailVerified === false ? 'unverified' : 'expired');
        setToggleErrFor(material.id);
        return;
      }
      const res = await fetch(`${FS_BASE}/biweekly_tests/${docId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ fields: {
          shared: { booleanValue: nextOpen },
          homeworkId: { stringValue: material.id },
          title: { stringValue: material.title },
          updatedAt: { timestampValue: new Date().toISOString() },
        } }),
      });
      if (res.status === 403) { setToggleError('forbidden'); setToggleErrFor(material.id); return; }
      if (!res.ok) { setToggleError('network'); setToggleErrFor(material.id); return; }
      setShareStatus((prev) => ({ ...prev, [docId]: nextOpen ? 'open' : 'locked' }));
    } catch {
      setToggleError('network');
      setToggleErrFor(material.id);
    } finally {
      setToggling(false);
    }
  }

  // Share a homework link: native share sheet first (phones), clipboard
  // fallback everywhere else — mirrors the worksheet's own Share button.
  async function shareHomework(material: KidGradeMaterial) {
    const url = new URL(material.href, window.location.href).toString();
    const text = `${material.title} — Creative Minds online homework`;
    if (navigator.share) {
      try { await navigator.share({ title: material.title, text, url }); return; } catch { /* user cancelled the sheet */ }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(material.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch { window.open(url, '_blank', 'noopener'); }
  }

  return (
    <section id="kid-grades" aria-labelledby="kid-grade-hub-title" className="cmc-section relative scroll-mt-24 overflow-hidden border-y border-white/10 bg-[#081522] py-20 sm:py-24 lg:py-28">

      {/* No full-bleed background photo here: the sphere environment is
          behind this panel and an opaque-ish image painted over it. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-slate-950/55" />
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 top-[-13rem] -z-10 h-[36rem] w-[36rem] rounded-full bg-cyan-500/[0.10] blur-[135px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 bottom-[-14rem] -z-10 h-[36rem] w-[36rem] rounded-full bg-indigo-500/[0.14] blur-[135px]" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.025)_1px,transparent_1px)] bg-[size:42px_42px] bg-[mask-image:radial-gradient(ellipse_at_50%_35%,black,transparent_78%)]" />

      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal>
        <header className="grid gap-9 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-3xl">
            <span className="cmc-eyebrow"><GraduationCap className="h-3.5 w-3.5" aria-hidden="true" /> Kid Program · Grades 5–12</span>
            <h2 id="kid-grade-hub-title" className="cmc-h2">A grade-by-grade home<br /><span className="cmc-gradient-text">for what comes next.</span></h2>
            <p className="cmc-lead">Build a clear path from Kid 5 through Kid 12. Kid 6 has Reading Future Connect 2, including the Unit 9 Smart Glasses homework; Kid 7 has Reading Future Change 1, and Kid 8 now has four live Reading Future Change 3 materials — a 16-unit Word List, Dictation, Unscramble, and four 15-question Review Tests covering Units 1–16, all built from the supplied PDFs. Kid 9 now has Reading Future Create 1 — a 16-unit Word List, a Dictation sheet that plays the book’s own audio tracks, an Unscramble sheet, Unit Tests and four Review Tests covering Units 1–16, plus the publisher’s eight-week syllabus. Kid 10 now has Reading Future Create 2 — the same five interactive sheets (16-unit Word List, Dictation, Unscramble, Unit Tests and Review Tests 1–4) plus the publisher syllabus PDF. Kid 11 starts with the Reading Future Create 3A syllabus, including clickable links to its supporting Drive resources, followed by worksheets and teacher-shared online homework — Units 2, 3, 4, 13, 14 and 15 each come as three separate homeworks, alongside the teacher-only Units 12–13 Secure Quiz. Kid 12 now starts with the Reading Future Create 3B syllabus — Units 9–16 with clickable Drive folders for writing, listening, reading, speaking, grammar and mock tests, on a light-blue card — followed by six Create 3 homework sheets: two Unit 9 Related sheets plus the four supplied Unit 9–11 assignments in teacher-requested order, each with its own teacher share switch and a preserved original PDF for teacher printing.</p>
          </div>
          <div className="flex max-w-md items-start gap-3 border-l border-cyan-200/25 pl-4 text-xs leading-relaxed text-slate-400 lg:mb-1">
            <Layers3 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-200" aria-hidden="true" />
            <p><strong className="font-semibold text-slate-200">One grade, one place.</strong><br />{READER_WORKBOOKS.length} Kid 1–11 classic reader workbooks plus {availableResourceCount} existing worksheet links across {availableGradeCount} Kid 5–12 grade groups.</p>
          </div>
        </header>
        </Reveal>

        {/* Kid 1–11 Classic Readers — cross-linked with the Reading Room (#library) */}
        <Reveal className="mt-10">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                Kid 1–11 · Young Learners Classic Readers
              </p>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Open the illustrated PDF workbook or complete the auto-graded activities online and press Submit to Teacher.
              </p>
            </div>
            <a
              href="#library"
              className="inline-flex items-center gap-1.5 rounded-full border border-cyan-300/30 bg-cyan-300/10 px-3 py-1.5 text-[11px] font-bold text-cyan-100 transition hover:border-cyan-200/60 hover:bg-cyan-300/20"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open Reading Room</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3" data-kid-readers-shelf>
            {READER_WORKBOOKS.map((reader) => (
              <article
                key={reader.id}
                data-kid-reader={reader.id}
                aria-label={`${reader.gradeLabel} reader: ${reader.title}`}
                className="flex flex-col justify-between rounded-2xl border border-cyan-200/25 bg-gradient-to-br from-cyan-400/[0.10] via-slate-900/90 to-indigo-500/[0.08] p-4 shadow-[0_20px_60px_-45px_rgba(34,211,238,.65)] transition duration-300 hover:-translate-y-1 hover:border-cyan-100/45 sm:p-5"
              >
                <div>
                  <div className="flex items-start gap-3.5">
                    <a
                      href={reader.bookHref}
                      className="block w-16 shrink-0 overflow-hidden rounded-lg border border-white/15 shadow-md transition hover:scale-[1.03]"
                      aria-label={`Read ${reader.title} (${reader.gradeLabel})`}
                    >
                      <img
                        src={reader.cover}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="aspect-[3/4] w-full object-cover"
                      />
                    </a>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-[var(--font-display)] text-2xl font-bold tracking-tight text-white">
                          {reader.gradeLabel}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/25 bg-emerald-200/[0.08] px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-100">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          PDF + Workbook
                        </span>
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold leading-snug text-cyan-50">{reader.title}</h3>
                      <p className="mt-0.5 text-[11px] text-slate-400">{reader.author}</p>
                      <p className="mt-0.5 text-[10px] text-slate-500">{reader.seriesLabel}</p>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] leading-relaxed text-slate-300">{reader.tagline}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
                  <a
                    href={reader.bookHref}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950/50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-100 transition hover:border-cyan-200/45 hover:text-white"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
                    <span>Read PDF</span>
                  </a>
                  <a
                    href={reader.workbookHref}
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-300/40 bg-cyan-400/15 px-2.5 py-1.5 text-[11px] font-bold text-cyan-100 transition hover:border-cyan-200/70 hover:bg-cyan-400/25"
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Workbook</span>
                  </a>
                  {isTeacher ? (
                    <button
                      type="button"
                      onClick={() => setReaderScoresFor(reader)}
                      aria-label={`View submitted scores for ${reader.gradeLabel} ${reader.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950/50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-200/45 hover:text-white"
                    >
                      <BarChart3 className="h-3.5 w-3.5 text-cyan-200" aria-hidden="true" />
                      <span>Scores</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setReaderMyScoreFor(reader)}
                      aria-label={`See your score on ${reader.gradeLabel} ${reader.title}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-slate-950/50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-cyan-200/45 hover:text-white"
                    >
                      <Trophy className="h-3.5 w-3.5 text-amber-200" aria-hidden="true" />
                      <span>My score</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => { void shareReaderWorkbook(reader); }}
                    aria-label={`Share ${reader.gradeLabel} ${reader.title} workbook link`}
                    title="Share workbook link with class"
                    className="ml-auto inline-flex items-center gap-1 rounded-lg border border-white/10 bg-slate-950/40 px-2 py-1.5 text-[11px] font-semibold text-slate-300 transition hover:border-cyan-200/40 hover:text-white"
                  >
                    {copiedId === reader.id ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal stagger className="cmc-grade-grid mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {KID_GRADE_RESOURCES.map((resource) => {
            const isAvailable = resource.status === 'available' && resource.materials.length > 0;
            const hasKid12TeacherFolder = resource.grade === 12 && isTeacher;
            const sheets = resource.materials.filter((material) => material.kind !== 'Online homework');
            const homework = resource.materials.filter((material) => material.kind === 'Online homework');
            // Fold math. Collapsed shows the first two rows PLUS every
            // homework that is currently open for the class — a homework the
            // teacher assigns must be visible on the folded card, so the
            // fold can never hide the assigned work behind "More". Students
            // count only viewer-visible rows: unshared homework stays
            // completely invisible to them, the fold is never a peek.
            const hwOpen = (material: KidGradeMaterial) => ((material.shareDoc && shareStatus[material.shareDoc]) || 'pending') === 'open';
            const expanded = !!hwExpanded[resource.grade];
            const viewerHomework = homework.filter((material) => !material.hideUntilShared || isTeacher || hwOpen(material));
            const foldedIds = new Set(viewerHomework.slice(0, 2).map((material) => material.id));
            const foldedHomework = viewerHomework.filter((material) => foldedIds.has(material.id) || hwOpen(material));
            const shownHomework = expanded ? viewerHomework : foldedHomework;
            const moreCount = viewerHomework.length - foldedHomework.length;
            return (
              <article key={resource.grade} aria-label={isAvailable ? `Kid ${resource.grade}, ${resource.materials.length} resources available` : `Kid ${resource.grade}, materials planned`} className={`flex min-h-[190px] flex-col rounded-2xl border p-4 transition duration-300 sm:p-5 ${isAvailable ? 'relative overflow-hidden border-cyan-200/25 bg-gradient-to-br from-cyan-400/[0.10] via-slate-900/90 to-indigo-500/[0.08] shadow-[0_20px_60px_-45px_rgba(34,211,238,.65)] hover:-translate-y-1 hover:border-cyan-100/45 hover:shadow-[0_28px_70px_-42px_rgba(34,211,238,.6)]' : 'border-white/[0.07] bg-slate-950/30 hover:border-white/15 hover:bg-slate-950/55'}`}>
                {isAvailable && GRADE_CARD_IMAGES[resource.grade] && (
                  <>
                    {/* AI artwork behind the card — decorative, pointer-transparent. */}
                    <img src={GRADE_CARD_IMAGES[resource.grade]} alt="" aria-hidden="true" loading="lazy" decoding="async" className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30" />
                    {/* Dark veil keeps the title, badge and worksheet links readable. */}
                    <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#081522]/55 via-[#081522]/72 to-[#081522]/88" />
                  </>
                )}
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span className={`font-[var(--font-display)] text-3xl font-bold tracking-tight ${isAvailable ? 'text-white' : 'text-slate-400'}`}>Kid {resource.grade}</span>
                  {isAvailable
                    ? <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/20 bg-emerald-200/[0.06] px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-emerald-100 uppercase"><CheckCircle2 className="h-3 w-3" aria-hidden="true" />{resource.materials.length} resources</span>
                    : <span className="inline-flex items-center gap-1.5 rounded-full border border-white/8 bg-white/[0.025] px-2.5 py-1 text-[9px] font-bold tracking-[0.12em] text-slate-500 uppercase"><Clock3 className="h-3 w-3" aria-hidden="true" />Planned</span>}
                </div>

                {isAvailable ? (
                  <>
                    <div className="relative z-10 mt-4"><h3 className="text-sm font-semibold leading-snug text-cyan-50">{GRADE_BOOK_NAMES[resource.grade] ?? `Kid ${resource.grade} learning materials`}</h3><p className="mt-1.5 text-[10px] leading-relaxed text-slate-500">Select a resource to open it:</p></div>
                    <div className="relative z-10 mt-3 space-y-2">
                      {sheets.map((material) => {
                        // Every shareDoc-gated sheet is a secure quiz (Units 12–13, Unit 15,
                        // Unit 16 …). Keying the treatment to the FIRST quiz's doc left the
                        // later quiz registrations without the teacher share button and let
                        // students open their links before the quiz was shared — gate on the
                        // material's own share gate instead.
                        const isSecureQuiz = Boolean(material.shareDoc && material.hideUntilShared);
                        const isSyllabus = material.kind === 'Course syllabus';
                        // Kid 12's syllabus card is light blue (dark text on sky),
                        // unlike Kid 11's dark burgundy syllabus surface.
                        const isKid12Syllabus = isSyllabus && resource.grade === 12;
                        const sDoc = material.shareDoc ?? '';
                        const sStatus: HomeworkShareStatus = (sDoc && shareStatus[sDoc]) || 'pending';
                        const sOpen = sStatus === 'open';
                        const sPending = sStatus === 'pending';
                        if (material.hideUntilShared && !isTeacher && !sOpen) return null;
                        const isTeacherOnly = isSecureQuiz;
                        return (
                        <Fragment key={material.id}>
                        <a
                          href={canOpen && (isSecureQuiz ? sOpen || isTeacher : true) ? material.href : undefined}
                          onClick={canOpen && (isSecureQuiz ? sOpen || isTeacher : true) ? undefined : (event) => {
                            event.preventDefault();
                            if (!canOpen) requestAuth({ mode: 'sign-up', contextPrompt: 'Sign up free to open Kid grade worksheets.' });
                          }}
                          role="link"
                          aria-disabled={!canOpen || (isSecureQuiz && !sOpen && !isTeacher)}
                          aria-label={canOpen ? `Open Kid ${resource.grade}: ${material.title}` : `Sign up to open Kid ${resource.grade}: ${material.title}`}
                          data-kid-syllabus-card={isSyllabus ? '' : undefined}
                          className={`group/link flex items-start gap-2 rounded-lg border p-2.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200 ${isSecureQuiz ? (sOpen ? 'border-amber-200/20 bg-amber-200/[0.06] hover:border-amber-100/40 hover:bg-amber-200/[0.10]' : 'border-white/10 bg-slate-950/50') : isKid12Syllabus ? 'border-sky-300/70 bg-sky-100 hover:border-sky-200 hover:bg-sky-50' : isSyllabus ? 'border-rose-300/30 bg-[#2b101d] hover:border-rose-200/55 hover:bg-[#351323]' : 'border-white/7 bg-slate-950/50 hover:border-cyan-200/25 hover:bg-cyan-200/[0.035]'}`}
                        >
                          <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md border ${isSecureQuiz ? 'border-amber-200/25 bg-amber-200/10 text-amber-200' : isKid12Syllabus ? 'border-sky-600/25 bg-sky-600/10 text-sky-800' : isSyllabus ? 'border-rose-200/25 bg-rose-200/10 text-rose-200' : 'border-cyan-200/15 bg-cyan-200/5 text-cyan-200'}`}>
                            {isSecureQuiz ? <Lock className="h-3 w-3" aria-hidden="true" /> : <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-1.5">
                              <span className={`block text-[10px] font-semibold leading-snug ${isKid12Syllabus ? 'text-sky-950 group-hover/link:text-sky-900' : isSyllabus ? 'text-rose-50 group-hover/link:text-white' : 'text-slate-200 group-hover/link:text-cyan-100'}`}>{material.title}</span>
                              {isTeacherOnly && <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/30 bg-amber-200/10 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.12em] text-amber-100 uppercase"><Lock className="h-2.5 w-2.5" /> Teacher only</span>}
                              {isSecureQuiz && sOpen && <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/30 bg-emerald-200/10 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.12em] text-emerald-100 uppercase"><CheckCircle2 className="h-2.5 w-2.5" /> Live</span>}
                              {isSecureQuiz && !sOpen && !isTeacher && sPending && <span className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 text-[8px] font-bold tracking-[0.12em] text-slate-400 uppercase"><Clock3 className="h-2.5 w-2.5" /> Checking</span>}
                            </span>
                            <span className={`mt-1 block text-[9px] leading-relaxed ${isKid12Syllabus ? 'text-sky-800' : isSyllabus ? 'text-rose-200/80' : 'text-slate-500'}`}>{material.kind}{material.units ? ` · ${material.units} units` : ''} {isSecureQuiz ? (isSyllabus ? '· Teacher-shared' : '· Timed · Secure · Leaderboard') : ''}</span>
                            <span className={`mt-1 block text-[9px] leading-relaxed ${isKid12Syllabus ? 'text-sky-900/80' : isSyllabus ? 'text-rose-100/75' : 'text-slate-600'}`}>{material.description}</span>
                            {isSecureQuiz && !sOpen && isTeacher && <span className="mt-1 block text-[9px] font-semibold text-amber-200">{isSyllabus ? 'Not shared — students can’t see this syllabus until you share it (key button).' : 'Not shared — students can’t see or open this quiz until you share it (key button).'}</span>}
                          </span>
                          {(canOpen && (isSecureQuiz ? sOpen || isTeacher : true))
                            ? <ArrowUpRight className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${isKid12Syllabus ? 'text-sky-700' : isSyllabus ? 'text-rose-200' : 'text-cyan-200/75'}`} aria-hidden="true" />
                            : <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />}
                        </a>
                        {isSecureQuiz && isTeacher && (
                          <div className="flex flex-wrap items-center gap-1.5 pl-8">
                            <button type="button" onClick={() => toggleHomeworkShare(material)} disabled={toggling || sPending} aria-label={sOpen ? `Close ${material.title}` : `Share ${material.title} with students`} className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[10px] font-bold transition disabled:opacity-60 ${sOpen ? 'border-emerald-200/25 bg-slate-950/50 text-emerald-100 hover:border-emerald-100/50 hover:bg-emerald-200/10' : 'border-amber-200/30 bg-amber-200/[0.08] text-amber-100 hover:border-amber-100/60 hover:bg-amber-200/[0.16]'}`}>
                              {sOpen ? <><Lock className="h-3 w-3" /> {isSyllabus ? 'Close syllabus' : 'Close quiz'}</> : <><KeyRound className="h-3 w-3" /> {isSyllabus ? 'Share syllabus with class' : 'Share quiz with class'}</>}
                            </button>
                            {sOpen && (
                              <button type="button" data-hw-scores={material.id} onClick={() => setScoresFor({ material, grade: resource.grade })} className="inline-flex items-center gap-1.5 rounded-md border border-cyan-200/25 bg-slate-950/50 px-2.5 py-1 text-[10px] font-bold text-cyan-100 hover:border-cyan-100/50 hover:bg-cyan-200/10"><BarChart3 className="h-3.5 w-3.5" /> Scores & violations</button>
                            )}
                            {sOpen && (
                              <button type="button" onClick={() => shareHomework(material)} className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-slate-950/50 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:border-white/20"><Share2 className="h-3.5 w-3.5" /> Share link</button>
                            )}
                          </div>
                        )}
                        {isSecureQuiz && isTeacher && toggleError && toggleErrFor === material.id && (
                          <div className="ml-8 flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-rose-300/20 bg-rose-400/[0.06] p-2 text-[9px] font-semibold leading-relaxed text-rose-300">
                            <Link2 className="h-3 w-3 shrink-0" />
                            <span className="min-w-0 flex-1">{toggleError === 'signed-out' && 'Sharing needs a teacher sign-in — no session found.'}{toggleError === 'expired' && 'Sign-in expired — sign in again.'}{toggleError === 'unverified' && `Email not verified — check ${toggleErrEmail||'your inbox'}.`}{toggleError === 'forbidden' && 'Teacher verification required.'}{toggleError === 'network' && 'Network error — try again.'}</span>
                          </div>
                        )}
                        </Fragment>
                        );
                      })}
                    </div>

                    {/* Online homework — shareable worksheets with a student
                        completion submit button on the page itself. */}
                    {homework.length > 0 && (
                      <div className="relative z-10 mt-4 border-t border-white/10 pt-3">
                        <div className="flex items-center gap-1.5">
                          <ClipboardList className="h-3.5 w-3.5 text-emerald-200" aria-hidden="true" />
                          <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-emerald-100">Online homework</span>
                        </div>
                        <div className="mt-2 space-y-2">
                          {shownHomework.map((material) => {
                            const docId = material.shareDoc ?? '';
                            const status: HomeworkShareStatus = (docId && shareStatus[docId]) || 'pending';
                            const isOpen = status === 'open';
                            const isPending = status === 'pending';
                            // Owner rule: a homework the teacher has NOT shared
                            // yet must not even be visible to students — the
                            // row (like the page tab) does not exist for them.
                            if (material.hideUntilShared && !isTeacher && !isOpen) return null;
                            const rowError = isTeacher && toggleError && toggleErrFor === material.id;
                            return (
                              <Fragment key={material.id}>
                                <div className={`group/hw flex flex-wrap items-start gap-2 rounded-lg border p-2.5 transition ${isOpen ? 'border-emerald-200/20 bg-emerald-200/[0.05] hover:border-emerald-100/40 hover:bg-emerald-200/[0.09]' : 'border-white/10 bg-slate-950/50'}`}>
                                  {isOpen ? (
                                    <a href={material.href} aria-label={`Open Kid ${resource.grade} homework: ${material.title}`} className="flex min-w-0 flex-1 items-start gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200">
                                      <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-200" aria-hidden="true" />
                                      <span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold leading-snug text-slate-100 group-hover/hw:text-emerald-50">{material.title}</span><span className="mt-1 block text-[9px] leading-relaxed text-slate-500">{material.kind}{material.units ? ` · ${material.units} units` : ''}</span><span className="mt-1 block text-[9px] leading-relaxed text-slate-600">{material.description}</span></span>
                                    </a>
                                  ) : (
                                    <span className="flex min-w-0 flex-1 items-start gap-2">
                                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                                      <span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold leading-snug text-slate-300">{material.title}</span><span className="mt-1 block text-[9px] leading-relaxed text-slate-500">{material.kind}</span><span className="mt-1 block text-[9px] leading-relaxed text-slate-600">{isPending ? 'Checking whether your teacher has opened this homework…' : isTeacher ? 'Not shared — students can’t see this homework until you open it.' : 'Locked — your teacher opens this homework for the class when it’s time.'}</span></span>
                                    </span>
                                  )}
                                  {isTeacher && material.printPdf && (
                                    <a
                                      href={material.printPdf}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      aria-label={`Open original printable PDF for ${material.title}`}
                                      title="Printable PDF (no answer key) — open or print"
                                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-200/25 bg-amber-200/[0.06] px-2 py-1.5 text-[9px] font-bold text-amber-100 transition hover:border-amber-100/50 hover:bg-amber-200/[0.12] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                                    >
                                      <Printer className="h-3 w-3" aria-hidden="true" /> PDF / Print
                                    </a>
                                  )}
                                  {isOpen && (
                                    <button type="button" onClick={() => shareHomework(material)} aria-label={`Share ${material.title} homework link`} title="Share this homework" className="shrink-0 rounded-md border border-emerald-200/25 bg-slate-950/50 p-1.5 text-emerald-100 transition hover:border-emerald-100/50 hover:bg-emerald-200/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200">
                                      {copiedId === material.id ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Share2 className="h-3.5 w-3.5" aria-hidden="true" />}
                                    </button>
                                  )}
                                  {/* Student-only: my own score for this homework. */}
                                  {isOpen && !isTeacher && (
                                    <button type="button" data-hw-my-score={material.id} onClick={() => setMyScoreFor({ material, grade: resource.grade })} aria-label={`See my score on ${material.title}`} title="See my own score" className="cmc-my-score-btn inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-[10px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--iri-c)]">
                                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> My score
                                    </button>
                                  )}
                                  {isTeacher && (
                                    <button type="button" onClick={() => toggleHomeworkShare(material)} disabled={toggling || isPending} aria-label={isOpen ? `Close ${material.title} homework for students` : `Share ${material.title} homework with students`} title={isOpen ? 'Homework is open — select to close it again' : 'Share with students — opens this homework for the class'} className={`shrink-0 rounded-md border p-1.5 transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 disabled:opacity-60 ${isOpen ? 'border-emerald-200/25 bg-slate-950/50 text-emerald-100 hover:border-emerald-100/50 hover:bg-emerald-200/10' : 'border-amber-200/30 bg-amber-200/[0.08] text-amber-100 hover:border-amber-100/60 hover:bg-amber-200/[0.16]'}`}>
                                      {isOpen ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />}
                                    </button>
                                  )}
                                  {/* Teacher-only: who handed this homework in and how they did. */}
                                  {isTeacher && (
                                    <button type="button" data-hw-scores={material.id} onClick={() => setScoresFor({ material, grade: resource.grade })} aria-label={`See the scores of ${material.title}`} className="inline-flex basis-full items-center justify-center gap-1.5 rounded-md border border-cyan-200/25 bg-slate-950/50 px-2 py-1.5 text-[10px] font-bold text-cyan-100 transition hover:border-cyan-100/50 hover:bg-cyan-200/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200">
                                      <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" /> Scores
                                    </button>
                                  )}
                                </div>
                                {rowError && (
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-rose-300/20 bg-rose-400/[0.06] p-2 text-[9px] font-semibold leading-relaxed text-rose-300">
                                    <Link2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    <span className="min-w-0 flex-1">
                                      {toggleError === 'signed-out' && 'Sharing needs a teacher sign-in on this device — no CMC session was found.'}
                                      {toggleError === 'expired' && 'Your sign-in expired before the share could be saved. Sign in again, then press the key once more.'}
                                      {toggleError === 'unverified' && `Almost there — Firebase allows the share only after the account's email is verified. Open the verification link we emailed ${toggleErrEmail || 'you'}, then press the key again.`}
                                      {toggleError === 'forbidden' && 'Firebase rejected the share write for this account — sharing needs a verified teacher account.'}
                                      {toggleError === 'network' && 'Could not reach Firestore — check the connection, then try again.'}
                                    </span>
                                    {(toggleError === 'signed-out' || toggleError === 'expired') && onOpenAuth && (
                                      <button type="button" onClick={onOpenAuth} className="shrink-0 rounded-md border border-emerald-200/30 bg-emerald-200/[0.08] px-2 py-1 text-[9px] font-bold text-emerald-100 transition hover:border-emerald-100/60 hover:bg-emerald-200/[0.16] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200">Sign in</button>
                                    )}
                                    {toggleError !== 'signed-out' && (
                                      <button type="button" onClick={() => toggleHomeworkShare(material)} disabled={toggling} className="shrink-0 rounded-md border border-white/15 bg-white/[0.04] px-2 py-1 text-[9px] font-bold text-slate-200 transition hover:border-white/30 hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200 disabled:opacity-60">Try again</button>
                                    )}
                                  </div>
                                )}
                              </Fragment>
                            );
                          })}
                        </div>
                        {(moreCount > 0 || expanded) && (
                          <button type="button" onClick={() => setHwExpanded((prev) => ({ ...prev, [resource.grade]: !prev[resource.grade] }))} aria-expanded={expanded} aria-label={expanded ? `Show fewer homework rows on the Kid ${resource.grade} card` : `Show ${moreCount} more homework row${moreCount === 1 ? '' : 's'} on the Kid ${resource.grade} card`} className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-emerald-200/25 bg-slate-950/50 px-2.5 py-1 text-[9px] font-bold text-emerald-100 transition hover:border-emerald-100/50 hover:bg-emerald-200/10 hover:text-emerald-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-200">
                            {expanded ? <ChevronUp className="h-3 w-3" aria-hidden="true" /> : <ChevronDown className="h-3 w-3" aria-hidden="true" />}
                            {expanded ? 'Show less' : `More homeworks · ${moreCount} more`}
                          </button>
                        )}
                        {!isTeacher && homework.every((material) => material.hideUntilShared && ((material.shareDoc && shareStatus[material.shareDoc]) || 'pending') !== 'open') && (
                          <p className="mt-2 text-[9px] leading-relaxed text-slate-600">Your teacher hasn’t shared homework here yet — it appears the moment they open it.</p>
                        )}
                        <p className="mt-2 text-[9px] leading-relaxed text-slate-500">{isTeacher ? 'Each homework has its own share switch — students only see the homeworks you have opened · they press “Submit to Teacher” when done · “Scores” lists who handed it in and how they did.' : 'Your teacher opens each homework here · students press “Submit to Teacher” when done.'}</p>
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="mt-4 min-h-[66px]"><h3 className="text-sm font-semibold leading-snug text-slate-300">Kid {resource.grade} learning materials</h3><p className="mt-2 text-[11px] leading-relaxed text-slate-500">Worksheets and created materials will be added here.</p></div>
                    <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-3"><span className="inline-flex items-center gap-1.5 text-[9px] font-medium text-slate-500"><BookOpen className="h-3 w-3" aria-hidden="true" /> Collection space reserved</span><span className="text-[9px] font-semibold text-slate-600">Coming later</span></div>
                  </>
                )}
                {hasKid12TeacherFolder && (
                  <a
                    href={KID_12_TEACHER_FOLDER_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open teacher-only Kid 11 and Kid 12 speaking tests and rubric copies in Google Drive"
                    className="relative z-10 mt-3 inline-flex items-start gap-2 rounded-lg border border-amber-200/25 bg-amber-200/[0.06] p-2.5 text-amber-50 transition hover:border-amber-100/45 hover:bg-amber-200/[0.10] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200"
                  >
                    <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-200" aria-hidden="true" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-[10px] font-semibold">Speaking tests &amp; rubric copies <ArrowUpRight className="h-3 w-3" aria-hidden="true" /></span>
                      <span className="mt-1 block text-[9px] leading-relaxed text-amber-100/65">Kid 11 + Kid 12 · Teacher only</span>
                    </span>
                  </a>
                )}
              </article>
            );
          })}
        </Reveal>

        <Reveal className="mt-5">
        <p className="flex items-start gap-2 text-[10px] leading-relaxed text-slate-600"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-300/60" aria-hidden="true" /><span>Kid 6, Kid 7 and Kid 8 worksheets open in this site with a back-to-CMC button and print options; the Kid 7 and Kid 8 dictation answer keys are teacher-locked. Kid 8 Reading Future Change 3 includes the 16-unit Word List, Dictation, and Unscramble sheets plus four 15-question Review Tests covering all 16 units; dictation track numbers follow the supplied PDF, but course audio is not hosted here. Review-test answer guidance is teacher-locked and should be reviewed: the supplied PDF contains no answer key. Kid 9’s Reading Future Create 1 card ships the same five worksheets — Word List, Dictation, Unscramble, Unit Test and Review Tests 1–4 — plus the publisher syllabus link. Kid 10’s Reading Future Create 2 card mirrors it with the same five sheets plus the preserved syllabus PDF. Kid 11 links to Reading Future Create 3 and its online homework opens here too — the teacher shares each homework separately (Units 2, 3, 4, 13, 14 and 15 each come as three homeworks, plus the Units 12–13 Secure Quiz · Version B live worksheet — 40 pts, 35-min timed — , the Unit 15 Secure Live Quiz — DNA Bank (Version A — 35 questions, 35 pts, 30-min timed) and the Unit 16 Secure Live Quiz — Domestication (40 items, 44 pts, 30-min timed), each with anti-screenshot/window-switch, violation report &amp; leaderboard, companion to Review Tests 1–4 and Unit 15/16 Homework 1–3 — so students only ever see assigned work). Its homework pages carry a Submit-to-Teacher button and class share link. Kid 12 starts with its light-blue Reading Future Create 3B syllabus card (Units 9–16, with clickable Drive folders), followed by teacher-shared online homework. Grades without linked material are intentionally marked planned. For older learners, see the GEP &amp; ISEC Program Resources section below.</span></p>
        </Reveal>
      </div>
      {isTeacher && scoresFor && (
        <KidHomeworkScores
          title={scoresFor.material.title}
          href={scoresFor.material.href}
          drillSlug={scoresFor.material.drillSlug}
          gradeLabel={`Kid ${scoresFor.grade}`}
          wholePage={scoresFor.material.id === 'kid-11-secure-quiz-u12-13' || scoresFor.material.id === 'kid-11-secure-quiz-u15' || scoresFor.material.id === 'kid-11-secure-quiz-u16'}
          kindLabel={(scoresFor.material.id === 'kid-11-secure-quiz-u12-13' || scoresFor.material.id === 'kid-11-secure-quiz-u15' || scoresFor.material.id === 'kid-11-secure-quiz-u16') ? 'Secure quiz scores & violations' : undefined}
          submitHint={(scoresFor.material.id === 'kid-11-secure-quiz-u12-13' || scoresFor.material.id === 'kid-11-secure-quiz-u15' || scoresFor.material.id === 'kid-11-secure-quiz-u16') ? 'A score arrives when a student finishes the quiz — it sends itself with the violation report at the end.' : undefined}
          onClose={() => setScoresFor(null)}
        />
      )}
      {!isTeacher && myScoreFor && (
        <KidMyHomeworkScore
          title={myScoreFor.material.title}
          href={myScoreFor.material.href}
          drillSlug={myScoreFor.material.drillSlug}
          gradeLabel={`Kid ${myScoreFor.grade}`}
          uid={session?.localId ?? ''}
          name={session?.displayName ?? ''}
          onOpenAuth={onOpenAuth}
          onClose={() => setMyScoreFor(null)}
        />
      )}
      {isTeacher && readerScoresFor && (
        <KidHomeworkScores
          title={`${readerScoresFor.title} — Interactive Workbook`}
          href={readerScoresFor.workbookHref}
          drillSlug={readerScoresFor.drillSlug}
          wholePage
          gradeLabel={readerScoresFor.gradeLabel}
          kindLabel="Reader workbook scores"
          submitHint="Students open the workbook in the Reading Room and press Submit to Teacher."
          onClose={() => setReaderScoresFor(null)}
        />
      )}
      {!isTeacher && readerMyScoreFor && (
        <KidMyHomeworkScore
          title={`${readerMyScoreFor.title} — Interactive Workbook`}
          href={readerMyScoreFor.workbookHref}
          drillSlug={readerMyScoreFor.drillSlug}
          wholePage
          gradeLabel={readerMyScoreFor.gradeLabel}
          uid={session?.localId ?? ''}
          name={session?.displayName ?? ''}
          onOpenAuth={onOpenAuth}
          onClose={() => setReaderMyScoreFor(null)}
        />
      )}
    </section>
  );
}
