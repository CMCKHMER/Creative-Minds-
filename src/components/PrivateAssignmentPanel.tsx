import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ClipboardList, Copy, Download, ExternalLink, KeyRound, Link2, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  createAssignment, deleteAssignment, deletePrivateTestKey, getAnswerSealCode, getPrivateTestKey, getTestKey, integrityFlagSummary, listAssignments, listScores, listSubmissions, putPrivateTestKey, putScore, putTestKey,
  RestError,
  type AssignmentDoc, type ScoreDoc, type SubmissionDoc,
} from '../lib/testDb';
import { getRestAuthUid } from '../lib/testDb';
import { gradeSubmission, mostMissedQuestions, type GradeResult, type TestKey } from '../lib/biweeklyGrading';
import {
  isPrivateAssignmentSlug,
  isPrivatePageSlug,
  privateAssignmentPath,
  testIdForSlug,
  validatePrivateTestKey,
  validatePrivateTestPair,
  validatePrivateTestPayload,
  validatePrivateTestPayloadPair,
  validateStoredPrivateTestKey,
} from '../lib/privateTestDelivery';
import { csvSafeText } from '../lib/csvSafe';
import { openSeal } from '../lib/answerSeal';
import { loadSealFiles } from '../lib/sealFiles';
import { buildTestKeyFromSeal, parsePrivateTestPayload } from '../lib/sealTestKey';
import { assignmentLight, ResultDot, submissionLight, type ResultLightState } from '../lib/resultLights';
import { findLiveAssignment, normalizeLiveDrill } from '../lib/liveResults';
import { loadTestCounts, type TestCounts } from '../lib/testCounts';
import { PLANNER_DRILL_SLUGS, PLANNER_WEEKS, plannerWeekLabel } from '../lib/plannerCatalog';

interface FirebaseClass { id: string; name?: string; program?: string; code?: string; teacherUid?: string }
interface Props {
  teacherUid?: string;
  classes?: FirebaseClass[];
  initialSlug?: string;
  initialAssignmentId?: string;
  initialResultsOpen?: boolean;
}
interface RowState { submission: SubmissionDoc; score?: ScoreDoc }

/** The dropdown mirrors the bi-weekly planner EXACTLY: the same drills, the
 *  same week grouping and the same labels (src/lib/plannerCatalog.ts is
 *  generated from the planner page and a contract test keeps it in sync).
 *  Tests that are not on the planner are not offered for new assignments —
 *  their earlier assignments and results stay readable in the list below. */
const CATALOG: readonly string[] = PLANNER_DRILL_SLUGS;

function localDateTimeValue(date: Date): string {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}

function appRootBase(): string {
  const path = window.location.pathname.replace(/index\.html$/, '');
  return `${window.location.origin}${path}`;
}

function assignmentSlug(assignment: AssignmentDoc): string {
  return assignment.testId.replace(/^biweek-/, '');
}

function assignmentUrl(assignment: AssignmentDoc): string {
  const slug = assignmentSlug(assignment);
  if (!isPrivatePageSlug(slug)) return '';
  // PDF drills (payload-delivered) need their installed payload before the
  // link is meaningful; the legacy twins ship their answer-free payload
  // inside the private page itself, so the link works right after creation.
  if (isPrivateAssignmentSlug(slug) && !assignment.questionPayload) return '';
  return appRootBase() + privateAssignmentPath(slug, assignment.id);
}

function newAssignmentId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID().replace(/-/g, '');
  return `a${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

async function assignmentKey(assignment: AssignmentDoc, teacherUid: string): Promise<TestKey | null> {
  const slug = assignmentSlug(assignment);
  if (!isPrivateAssignmentSlug(slug)) return getTestKey(assignment.testId);
  const installedKey = await getPrivateTestKey(assignment.id, teacherUid);
  if (!installedKey) return null;
  if (installedKey.testId !== assignment.testId) {
    throw new Error('The installed answer key does not belong to this assignment.');
  }
  if (!assignment.questionPayload) {
    throw new Error('This private assignment has no answer-free payload. Reinstall its key and assignment.');
  }
  const payload = validatePrivateTestPayload(assignment.questionPayload, slug);
  const key = validateStoredPrivateTestKey(installedKey, slug, assignment.id, teacherUid);
  validatePrivateTestPayloadPair(payload, key.questionPayload);
  validatePrivateTestPair(payload, key);
  return key;
}

function errorMessage(error: unknown): string {
  return error instanceof RestError ? error.message : error instanceof Error ? error.message : 'Could not complete the private assignment request.';
}

/** A 403 on create is usually NOT a sign-in problem (the assignment list
 *  loading already proves verified-teacher + uid match); it is the rules'
 *  class-ownership lookup: test_assignments create re-reads classes/{classId}
 *  and requires its teacherUid to equal the signed-in Firebase uid. Name
 *  that check — and the redeploy escape hatch if every class fails — instead
 *  of surfacing Firestore's raw "Missing or insufficient permissions." */
function createErrorMessage(error: unknown, cls?: FirebaseClass): string {
  const raw = errorMessage(error);
  if (error instanceof RestError && error.status === 403) {
    const classLabel = cls?.name || cls?.id || 'the selected class';
    return `Firestore refused this assignment for class “${classLabel}”. Your account can read your assignment list, so sign-in is fine — this is the class-ownership check: the class record in Firestore must be stamped with your signed-in Firebase teacher account. Use a class created while signed in with that account. If every class fails this way, redeploy the latest rules (firebase deploy --only firestore:rules) and try again. (Firestore said: ${raw})`;
  }
  return raw;
}

/**
 * Private assignment delivery for tests whose question files must never be
 * deployed as public HTML. The answer key is uploaded separately to the
 * owner-only private_test_keys collection; only the answer-free payload is embedded
 * in the assignment document readable by the authorized class.
 */
export function PrivateAssignmentPanel({ teacherUid, classes = [], initialSlug, initialAssignmentId, initialResultsOpen = false }: Props) {
  const requestedSlug = normalizeLiveDrill(initialSlug);
  const deepLink = useRef({
    drill: typeof initialSlug === 'string' ? initialSlug : '',
    assignmentId: typeof initialAssignmentId === 'string' ? initialAssignmentId : '',
    // A requested link stays pending even when its input is malformed or
    // empty; otherwise refreshAssignments would select the first assignment.
    pending: initialResultsOpen,
  });
  const [restUid, setRestUid] = useState('');
  const [slug, setSlug] = useState(requestedSlug && isPrivatePageSlug(requestedSlug) ? requestedSlug : PLANNER_DRILL_SLUGS[0]);
  const [classId, setClassId] = useState('');
  const [minutes, setMinutes] = useState(20);
  const [closesAt, setClosesAt] = useState(() => localDateTimeValue(new Date(Date.now() + 7 * 24 * 3600_000)));
  const [questionFile, setQuestionFile] = useState<File | null>(null);
  const [keyFile, setKeyFile] = useState<File | null>(null);
  const [assignments, setAssignments] = useState<AssignmentDoc[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<{ tone: 'info' | 'ok' | 'err'; text: string }>({ tone: 'info', text: '' });
  const [rows, setRows] = useState<Record<string, RowState>>({});
  const [assignmentLights, setAssignmentLights] = useState<Record<string, ResultLightState>>({});
  const [key, setKey] = useState<TestKey | null>(null);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [counts, setCounts] = useState<TestCounts | null>(null);

  const selected = CATALOG.includes(slug) ? slug : CATALOG[0];
  const selectedTitle = counts?.[selected]?.title || selected;
  const firestoreDelivered = isPrivateAssignmentSlug(selected);
  const ownedClasses = classes.filter((cls) => cls.teacherUid === restUid);
  const selectedAssignment = useMemo(() => assignments.find((assignment) => assignment.id === selectedId) ?? null, [assignments, selectedId]);
  const selectedUrl = selectedAssignment ? assignmentUrl(selectedAssignment) : '';

  useEffect(() => {
    let alive = true;
    void loadTestCounts().then((c) => { if (alive) setCounts(c); }).catch(() => { /* picker falls back to slugs */ });
    return () => { alive = false; };
  }, []);

  const refreshAssignments = useCallback(async () => {
    if (!restUid) { setAssignments([]); setSelectedId(''); return; }
    try {
      const list = await listAssignments(restUid);
      setAssignments(list);
      const pending = deepLink.current;
      if (pending.pending) {
        const match = findLiveAssignment(list, pending.drill, pending.assignmentId);
        if (match) {
          pending.pending = false;
          setSlug(assignmentSlug(match));
          setSelectedId(match.id);
        } else {
          // Never open another drill's answer sheet for a deep link that has
          // no matching private assignment yet.
          setSelectedId('');
        }
      } else {
        setSelectedId((current) => current || list[0]?.id || '');
      }
      setStatus({ tone: 'info', text: '' });
    } catch (error) {
      setStatus({ tone: 'err', text: errorMessage(error) });
    }
  }, [restUid]);

  useEffect(() => {
    let alive = true;
    setRestUid('');
    void getRestAuthUid().then((uid) => {
      if (!alive) return;
      if (teacherUid && uid !== teacherUid) {
        setStatus({ tone: 'err', text: 'Private assignments require the same Firebase teacher account shown in the dashboard. Sign in with that Firebase teacher account and try again.' });
        return;
      }
      setRestUid(uid ?? '');
    }).catch(() => { if (alive) setRestUid(''); });
    return () => { alive = false; };
  }, [teacherUid]);
  useEffect(() => { void refreshAssignments(); }, [refreshAssignments]);

  const loadResults = useCallback(async () => {
    if (!selectedAssignment || !restUid) return;
    try {
      const [submissions, scores, installedKey] = await Promise.all([
        listSubmissions(selectedAssignment.id, restUid),
        listScores(selectedAssignment.id, restUid),
        assignmentKey(selectedAssignment, restUid),
      ]);
      const byId = new Map(scores.map((score) => [score.id, score]));
      setRows(Object.fromEntries(submissions.map((submission) => [submission.id, { submission, score: byId.get(submission.id) }])));
      setKey(installedKey);
      setLastSync(new Date());
      setStatus((current) => current.tone === 'ok' ? current : {
        tone: 'info',
        text: submissions.length ? `${submissions.length} private submission${submissions.length === 1 ? '' : 's'} · private to you & the CMC admin` : 'No private submissions yet.',
      });
    } catch (error) {
      setStatus({ tone: 'err', text: errorMessage(error) });
    }
  }, [selectedAssignment, restUid]);

  useEffect(() => {
    setRows({}); setKey(null); setLastSync(null);
    if (selectedAssignment) void loadResults();
  }, [selectedAssignment, loadResults]);

  // Status light per assignment (grey none / amber finished-ungraded /
  // green graded-pass / red graded-fail). Best-effort: any failure leaves
  // the grey 'none' light; the selected assignment's light is refined from
  // its loaded rows at render time.
  useEffect(() => {
    if (!restUid || assignments.length === 0) { setAssignmentLights({}); return; }
    let cancelled = false;
    void Promise.all(assignments.map(async (assignment) => {
      try {
        const [subs, scores] = await Promise.all([
          listSubmissions(assignment.id, restUid),
          listScores(assignment.id, restUid),
        ]);
        const byId: Record<string, { scorePct: number }> = {};
        for (const sc of scores ?? []) byId[sc.id] = sc;
        return [assignment.id, assignmentLight((subs ?? []).map((x) => x.id), byId)] as const;
      } catch {
        return [assignment.id, 'none'] as const;
      }
    })).then((entries) => { if (!cancelled) setAssignmentLights(Object.fromEntries(entries)); });
    return () => { cancelled = true; };
  }, [assignments, restUid]);

  const createPrivateAssignment = async () => {
    const cls = ownedClasses.find((item) => item.id === classId);
    const qFile = questionFile;
    const kFile = keyFile;
    if (!restUid) { setStatus({ tone: 'err', text: 'Sign in with your Firebase teacher account before creating a private assignment.' }); return; }
    if (!cls || (cls.teacherUid && cls.teacherUid !== restUid)) { setStatus({ tone: 'err', text: 'Choose a class that you own. Another teacher’s class cannot be used for this assignment.' }); return; }
    if (firestoreDelivered && (!qFile || !kFile)) { setStatus({ tone: 'err', text: 'Choose both the external .questions.json and .key.json files. Neither file is stored in Git.' }); return; }
    if (!closesAt || new Date(closesAt).getTime() <= Date.now()) { setStatus({ tone: 'err', text: 'Choose a closing time in the future.' }); return; }
    setBusy(true);
    setStatus({ tone: 'info', text: 'Validating and publishing the private assignment…' });
    const assignmentId = newAssignmentId();
    let keyWritten = false;
    let assignmentCreated = false;
    try {
      let created: AssignmentDoc;
      if (firestoreDelivered) {
        // Re-check here so TypeScript narrows the files; the catch below
        // surfaces it through the status line if it ever fires.
        if (!qFile || !kFile) throw new Error('Choose both the external .questions.json and .key.json files. Neither file is stored in Git.');
        const payload = validatePrivateTestPayload(JSON.parse(await qFile.text()), selected);
        const answerKey = validatePrivateTestKey(JSON.parse(await kFile.text()), selected, payload.questions.length);
        validatePrivateTestPair(payload, answerKey);
        // Write the owner-only key with an exact answer-free payload snapshot.
        // It is never included in the student assignment payload. Cleanup below
        // is allowed only for an orphan; once assignment creation succeeds the
        // key is part of the live pairing and must remain installed.
        await putPrivateTestKey(answerKey, restUid, assignmentId, payload);
        keyWritten = true;
        created = await createAssignment({
          assignmentId,
          testId: payload.testId,
          title: payload.meta.title,
          classId: cls.id,
          className: cls.name || cls.id,
          teacherUid: restUid,
          opensAt: new Date().toISOString(),
          closesAt: new Date(closesAt).toISOString(),
          durationMinutes: minutes,
          questionPayload: payload,
          questionCount: payload.questions.length,
        });
        setKey(answerKey);
        setQuestionFile(null); setKeyFile(null);
      } else {
        // Legacy twin: the assignment document is metadata only (the rules
        // forbid a payload on these testIds) — the twin page itself carries
        // the answer-free questions, and grading reads test_keys/{testId}.
        created = await createAssignment({
          assignmentId,
          testId: testIdForSlug(selected),
          title: selectedTitle,
          classId: cls.id,
          className: cls.name || cls.id,
          teacherUid: restUid,
          opensAt: new Date().toISOString(),
          closesAt: new Date(closesAt).toISOString(),
          durationMinutes: minutes,
        });
      }
      assignmentCreated = true;
      setAssignments((current) => [created, ...current.filter((item) => item.id !== created.id)]);
      deepLink.current.pending = false;
      setSelectedId(created.id);
      const url = assignmentUrl(created);
      setStatus({ tone: 'ok', text: `Private assignment created. Share only this link: ${url}` });
    } catch (error) {
      if (keyWritten && !assignmentCreated) {
        try { await deletePrivateTestKey(assignmentId); } catch { /* rules permit deletion only while the key is orphaned */ }
      }
      setStatus({ tone: 'err', text: createErrorMessage(error, cls) });
    } finally {
      setBusy(false);
    }
  };

  /** Delete assignment records only. Test shells, keys, submissions, scores,
   *  and result documents remain available for historical grading. */
  const removeAssignments = async (targets: AssignmentDoc[]) => {
    if (!restUid || busy || targets.length === 0) return;
    if (targets.some((assignment) => assignment.teacherUid !== restUid)) {
      setStatus({ tone: 'err', text: 'Only assignments owned by the signed-in verified teacher can be deleted.' });
      return;
    }
    const deletingAll = targets.length === assignments.length;
    const subject = deletingAll
      ? `all ${targets.length} private assignment record${targets.length === 1 ? '' : 's'}`
      : `“${targets[0].title}”`;
    const confirmed = window.confirm(
      `Permanently delete ${subject}? Test files, answer keys, student submissions, scores, and result documents are not deleted. Existing private result links may stop opening because their assignment will be removed.`,
    );
    if (!confirmed) return;

    setBusy(true);
    setStatus({ tone: 'info', text: `Deleting ${subject}…` });
    const deletedIds = new Set<string>();
    const failures: string[] = [];
    try {
      for (const assignment of targets) {
        try {
          await deleteAssignment(assignment.id);
          deletedIds.add(assignment.id);
        } catch (error) {
          failures.push(`${assignment.title}: ${errorMessage(error)}`);
        }
      }
      setAssignments((current) => current.filter((assignment) => !deletedIds.has(assignment.id)));
      if (deletedIds.has(selectedId)) {
        setSelectedId('');
        setRows({});
        setKey(null);
        setLastSync(null);
        deepLink.current.pending = false;
      }
      if (deletedIds.size === targets.length) {
        setStatus({
          tone: 'ok',
          text: `Deleted ${deletedIds.size} assignment record${deletedIds.size === 1 ? '' : 's'}. Test files, answer keys, submissions, scores, and result documents were kept.`,
        });
      } else {
        setStatus({ tone: 'err', text: `Deleted ${deletedIds.size} of ${targets.length} assignment records. ${failures.join(' ')}` });
      }
    } finally {
      setBusy(false);
    }
  };

  const gradeNow = async () => {
    if (!selectedAssignment || !restUid) return;
    setBusy(true);
    try {
      const installedKey = key ?? await assignmentKey(selectedAssignment, restUid);
      if (!installedKey) throw new Error('Install the answer key before grading. The student payload never contains it.');
      setKey(installedKey);
      const submissions = await listSubmissions(selectedAssignment.id, restUid);
      for (const submission of submissions) {
        const grade: GradeResult = gradeSubmission(installedKey, submission.answers ?? {});
        await putScore(submission, grade, restUid, restUid);
      }
      await loadResults();
      setStatus({ tone: 'ok', text: `Graded ${submissions.length} private submission${submissions.length === 1 ? '' : 's'} on this teacher device.` });
    } catch (error) {
      setStatus({ tone: 'err', text: errorMessage(error) });
    } finally { setBusy(false); }
  };

  // Legacy keys historically arrived as files only the repo owner had
  // (../private-test-keys/*.key.json). A signed-in teacher can instead open
  // the sealed practice test right here — the seal code is already in
  // Firestore for verified teachers — and install test_keys/{testId}.
  const installKey = async () => {
    if (!selectedAssignment || !restUid || isPrivateAssignmentSlug(assignmentSlug(selectedAssignment))) return;
    setBusy(true);
    try {
      const slug = assignmentSlug(selectedAssignment);
      const found = await getAnswerSealCode();
      if (!found?.code) throw new Error('The answer-seal code is not installed yet. It is installed once by the site owner in the Bi-Weekly Tests panel; after that, keys install from here with one click.');
      const { pub, bundle } = await loadSealFiles();
      const seal = bundle.seals[slug];
      if (!seal) throw new Error(`No sealed answer key exists for “${slug}” yet.`);
      const pagePath = `${window.location.pathname.replace(/index\.html$/, '')}biweek-planner/tests/private/${encodeURIComponent(slug)}.html`;
      const pageRes = await fetch(pagePath, { cache: 'no-cache' });
      if (!pageRes.ok) throw new Error(`Could not load the private test page (HTTP ${pageRes.status}).`);
      const payload = parsePrivateTestPayload(await pageRes.text());
      if (payload.testId && payload.testId !== selectedAssignment.testId) throw new Error('That private page belongs to a different test than this assignment.');
      const sealPayload = await openSeal(pub, found.code, slug, seal);
      const key = buildTestKeyFromSeal({
        testId: selectedAssignment.testId,
        title: selectedAssignment.title || payload.meta?.title || slug,
        payload,
        seal: sealPayload,
      });
      await putTestKey(key, restUid);
      setKey(key);
      setStatus({ tone: 'ok', text: `Answer key installed for “${key.title}” (${key.questions.length} questions). Press Grade now to score the submissions.` });
    } catch (error) {
      setStatus({ tone: 'err', text: errorMessage(error) });
    } finally {
      setBusy(false);
    }
  };

  const copyLink = async () => {
    if (!selectedUrl) return;
    try {
      await navigator.clipboard.writeText(selectedUrl);
      setStatus({ tone: 'ok', text: 'Private student link copied. Send it only to the intended students.' });
    } catch { setStatus({ tone: 'info', text: selectedUrl }); }
  };

  const exportCsv = () => {
    const cell = (value: unknown) => {
      const text = csvSafeText(typeof value === 'number' ? value : String(value ?? ''));
      return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
    };
    const lines = [['Student', 'Score %', 'Correct', 'Total', 'Submitted', 'Integrity flags', 'Answers'].join(',')];
    Object.values(rows).forEach(({ submission, score }) => {
      lines.push([submission.studentName, score?.scorePct ?? 'pending', score?.correctCount ?? '', score?.totalCount ?? key?.questions.length ?? '', submission.submittedAt, integrityFlagSummary(submission.integrity).label, JSON.stringify(submission.answers)].map(cell).join(','));
    });
    const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `private-${selected}.csv`; anchor.click(); URL.revokeObjectURL(url);
  };

  const rowList = Object.values(rows).sort((a, b) => String(b.submission.submittedAt).localeCompare(String(a.submission.submittedAt)));

  const flagsCell = (submission: SubmissionDoc) => {
    const flags = integrityFlagSummary(submission.integrity);
    return flags.total > 0
      ? <span className="text-rose-300" title={flags.label}>⚠ {flags.total}</span>
      : <span className="text-emerald-300" title={flags.label}>✓</span>;
  };
  const missed = useMemo(() => {
    if (!key) return [];
    const graded: Record<string, GradeResult> = {};
    rowList.forEach(({ submission, score }) => {
      if (score) graded[submission.id] = { correctCount: score.correctCount, totalCount: score.totalCount, scorePct: score.scorePct, perSkill: score.perSkill, missed: score.missed, blank: [] };
      else graded[submission.id] = gradeSubmission(key, submission.answers ?? {});
    });
    return mostMissedQuestions(graded);
  }, [key, rowList]);

  return (
    <section data-private-assignment-panel data-live-drill={requestedSlug || undefined} data-live-results-open={initialResultsOpen && selectedAssignment ? 'true' : undefined} className="mt-8 rounded-2xl border border-violet-400/25 bg-slate-950/50 p-5 sm:p-6" aria-labelledby="private-assignment-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-violet-300"><ShieldCheck className="h-3.5 w-3.5" /> Server-enforced private delivery</p>
          <h3 id="private-assignment-title" className="mt-1 font-[var(--font-display)] text-lg font-bold text-white">Private test assignments</h3>
          <p className="mt-1 max-w-2xl text-[11px] leading-relaxed text-slate-400">Private-assignment drills are assigned here — there is no invite link. The four Week 7 direct HTML previews remain verified-teacher-only and do not create student assignment links. A student must open a teacher-created assignment link while signed in and enrolled; Firestore checks enrollment, the test and the assignment window before anything is shown.</p>
        </div>
        <ClipboardList className="h-5 w-5 text-violet-300" aria-hidden="true" />
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        <label className="text-[11px] font-semibold text-slate-300">Private test
          <select value={slug} onChange={(event) => { deepLink.current.pending = false; setSlug(normalize(event.target.value)); setSelectedId(''); setQuestionFile(null); setKeyFile(null); }} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white">
            {PLANNER_WEEKS.map((week) => (
              <optgroup key={week.week} label={plannerWeekLabel(week)}>
                {week.drills.map((drill) => {
                  const n = counts?.[drill.slug]?.total;
                  return <option key={drill.slug} value={drill.slug}>{n ? `${drill.label} — ${n} question${n === 1 ? '' : 's'}` : drill.label}</option>;
                })}
              </optgroup>
            ))}
          </select>
        </label>
        <label className="text-[11px] font-semibold text-slate-300">Assigned class
          <select value={classId} onChange={(event) => setClassId(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white">
            <option value="">Choose a class…</option>
            {ownedClasses.map((cls) => <option key={cls.id} value={cls.id}>{cls.name || cls.id}{cls.program ? ` · ${cls.program}` : ''}</option>)}
          </select>
        </label>
        <label className="text-[11px] font-semibold text-slate-300">Duration (minutes)
          <input type="number" min={5} max={180} value={minutes} onChange={(event) => setMinutes(Math.max(5, Math.min(180, Number(event.target.value) || 20)))} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white" />
        </label>
        <label className="text-[11px] font-semibold text-slate-300">Closes
          <input type="datetime-local" value={closesAt} onChange={(event) => setClosesAt(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white" />
        </label>
        {firestoreDelivered ? <>
          <label className="text-[11px] font-semibold text-slate-300">External questions (.questions.json)
            <input type="file" accept=".json,application/json" onChange={(event) => setQuestionFile(event.target.files?.[0] ?? null)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-violet-500/20 file:px-2 file:py-1 file:text-violet-200" />
          </label>
          <label className="text-[11px] font-semibold text-slate-300">External answer key (.key.json)
            <input type="file" accept=".json,application/json" onChange={(event) => setKeyFile(event.target.files?.[0] ?? null)} className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-300 file:mr-3 file:rounded-md file:border-0 file:bg-violet-500/20 file:px-2 file:py-1 file:text-violet-200" />
          </label>
        </> : <p className="text-[11px] leading-relaxed text-slate-500 lg:col-span-2">No question files needed for this drill — its answer-free questions ship inside the private page, and the assignment only carries the class and the window. Grading uses the drill's installed answer key.</p>}
      </div>
      {firestoreDelivered && <p className="mt-2 text-[10px] leading-relaxed text-slate-500">Keep both JSON files outside the repository. The question file must have no answer fields; the key is uploaded only to the owner-private private_test_keys collection for this assignment.</p>}
      <button type="button" onClick={() => void createPrivateAssignment()} disabled={busy || !restUid || !classId || (firestoreDelivered && (!questionFile || !keyFile))} className="mt-3 rounded-lg bg-gradient-to-r from-violet-400 to-cyan-400 px-4 py-2 text-xs font-bold text-slate-950 disabled:cursor-not-allowed disabled:opacity-40">
        {busy ? 'Working…' : 'Create private assignment'}
      </button>
      {!restUid && <p className="mt-2 text-[11px] text-amber-200">Sign in with your verified teacher account to enable assignment creation.</p>}

      {status.text && <p role="status" className={`mt-3 break-words rounded-lg border px-3 py-2 text-[11px] leading-relaxed ${status.tone === 'err' ? 'border-rose-400/30 bg-rose-400/10 text-rose-200' : status.tone === 'ok' ? 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200' : 'border-white/10 bg-white/5 text-slate-300'}`}>{status.text}</p>}

      <div className="mt-5 grid gap-4 lg:grid-cols-[280px_1fr]">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Your private assignments</p>
            <button
              type="button"
              data-delete-all-assignments
              onClick={() => void removeAssignments(assignments)}
              disabled={busy || !restUid || assignments.length === 0}
              className="rounded-md border border-rose-400/30 px-2 py-1 text-[10px] font-bold text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Delete all
            </button>
          </div>
          {assignments.length > 0 && <p className="mt-1 text-[10px] leading-relaxed text-slate-500">Delete removes assignment records only; test files, keys, submissions, scores, and result documents are kept.</p>}
          {assignments.length === 0 && <p className="mt-2 text-[11px] text-slate-600">None yet.</p>}
          <div className="mt-2 space-y-2">
            {assignments.map((assignment) => (
              <div key={assignment.id} data-assignment-id={assignment.id} className={`rounded-lg border ${selectedId === assignment.id ? 'border-violet-400/60 bg-violet-400/10' : 'border-white/10 bg-slate-950/40'}`}>
                <button type="button" onClick={() => { deepLink.current.pending = false; setSelectedId(assignment.id); }} className="w-full p-3 text-left">
                  <span className="flex items-center gap-2 text-xs font-bold text-white"><ResultDot state={assignmentLights[assignment.id] ?? 'none'} />{assignment.title}</span>
                  <span className="mt-1 block text-[10px] text-slate-500">{assignment.className} · {assignment.questionPayload ? `${assignment.questionCount ?? assignment.questionPayload.questions.length} questions` : 'questions from its private page'}</span>
                </button>
                <div className="flex justify-end border-t border-white/5 px-3 py-2">
                  <button
                    type="button"
                    aria-label={`Delete ${assignment.title} assignment`}
                    onClick={() => void removeAssignments([assignment])}
                    disabled={busy || !restUid}
                    className="rounded-md border border-rose-400/20 px-2 py-1 text-[10px] text-rose-200 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="min-w-0 rounded-xl border border-white/10 bg-slate-950/40">
          {!selectedAssignment ? <p className="p-8 text-center text-xs text-slate-500">Create or select an assignment to copy its private link and view results.</p> : <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 p-4">
              <div><h4 className="flex items-center gap-2 text-sm font-bold text-white"><ResultDot state={assignmentLight(rowList.map((row) => row.submission.id), Object.fromEntries(rowList.map((row) => [row.submission.id, row.score]))) } />{selectedAssignment.title}</h4><p className="mt-1 text-[10px] text-slate-500">{selectedAssignment.className} · {rowList.length} submitted {lastSync ? `· synced ${lastSync.toLocaleTimeString()}` : ''}</p></div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => void loadResults()} className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-200"><RefreshCw className="mr-1 inline h-3 w-3" />Refresh</button>
                {!key && !isPrivateAssignmentSlug(assignmentSlug(selectedAssignment)) && (
                  <button type="button" onClick={() => void installKey()} disabled={busy} className="rounded-md border border-amber-400/40 px-2 py-1 text-[10px] text-amber-200 disabled:opacity-40"><KeyRound className="mr-1 inline h-3 w-3" />Install answer key</button>
                )}
                <button type="button" onClick={() => void gradeNow()} disabled={busy || !key} className="rounded-md border border-violet-400/30 px-2 py-1 text-[10px] text-violet-200 disabled:opacity-40">Grade now</button>
                <button type="button" onClick={exportCsv} disabled={!rowList.length} className="rounded-md border border-white/10 px-2 py-1 text-[10px] text-slate-200 disabled:opacity-40"><Download className="mr-1 inline h-3 w-3" />CSV</button>
              </div>
            </div>
            {selectedUrl ? <div className="border-b border-white/10 p-4">
              <p className="break-all rounded-lg bg-cyan-400/5 p-2 font-mono text-[10px] text-cyan-100">{selectedUrl}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => void copyLink()} className="flex items-center gap-1 rounded-md bg-cyan-400/15 px-2.5 py-1.5 text-[10px] font-bold text-cyan-100"><Copy className="h-3 w-3" />Copy private student link</button>
                <a href={selectedUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 rounded-md border border-white/10 px-2.5 py-1.5 text-[10px] text-slate-200"><ExternalLink className="h-3 w-3" />Open authorized preview</a>
              </div>
            </div> : <p className="border-b border-white/10 p-4 text-[11px] text-amber-200">This assignment has no private student link — its test is not privately deliverable. Keep earlier results readable; do not share old invite links.</p>}
            {missed.length > 0 && <p className="border-b border-white/10 px-4 py-2 text-[11px] text-amber-200">Re-teach: {missed.map((item) => `Q${item.qnum} (${Math.round(item.rate * 100)}%)`).join(' · ')}</p>}
            {rowList.length === 0 ? <p className="p-8 text-center text-xs text-slate-500">No submissions yet. Student answers and scores are visible only to the assigning teacher and the CMC admin.</p> : <div className="overflow-x-auto"><table className="w-full text-xs"><thead className="bg-slate-900/50 text-[10px] uppercase text-slate-500"><tr><th className="px-3 py-2 text-left">Student</th><th className="px-3 py-2 text-center">Score</th><th className="px-3 py-2 text-center">Flags</th><th className="px-3 py-2 text-right">Submitted</th></tr></thead><tbody>{rowList.map(({ submission, score }) => <tr key={submission.id} className="border-t border-white/5"><td className="px-3 py-2 text-slate-200"><ResultDot state={submissionLight(score)} /> {submission.studentName}</td><td className="px-3 py-2 text-center">{score ? <span className="font-bold text-cyan-200">{score.scorePct}% <span className="font-normal text-slate-500">({score.correctCount}/{score.totalCount})</span></span> : <span className="text-slate-500">Pending grade</span>}</td><td className="px-3 py-2 text-center text-[10px]">{flagsCell(submission)}</td><td className="px-3 py-2 text-right text-slate-500">{new Date(submission.submittedAt).toLocaleString()}</td></tr>)}</tbody></table></div>}
          </>}
        </div>
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[10px] text-slate-500"><Link2 className="h-3 w-3" /> Private links use ?assignment=…, never the public ?invite=… flow.</p>
    </section>
  );
}

function normalize(value: string): string {
  return value.replace(/\.html$/, '');
}
