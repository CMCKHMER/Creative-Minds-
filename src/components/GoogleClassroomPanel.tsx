import { useCallback, useEffect, useRef, useState } from 'react';
import { GraduationCap, Loader2, Share2 } from 'lucide-react';
import {
  googleClient,
  type CmcGoogleClient,
  type GoogleCourse,
  type GoogleCourseWork,
  type GoogleSubmission,
} from '../lib/google';

/**
 * Google Classroom panel for the teacher-only Tools page.
 *
 * Two tiers, both handled here:
 *  - Level 0 (always): "Share to Classroom" opens Google's own share dialog.
 *    Works with no configuration at all (falls back to a plain window.open
 *    when the cmc-google script was never loaded).
 *  - Level 1/2 (needs VITE_GOOGLE_CLIENT_ID at build time): the teacher
 *    connects their Google account in the browser, then this panel lists
 *    their classes, posts assignments/announcements/materials, reads
 *    submissions, pushes grades back, and can save a submissions CSV to
 *    Drive. The token lives only in memory (see cmc-google.js).
 *
 * This panel is rendered inside TeacherToolsPage's RoleGate, so students
 * never see it; Classroom also enforces teacher-only writes server-side.
 */

type PostKind = 'assignment' | 'announcement' | 'material';

const inputCls =
  'w-full rounded-lg border border-white/10 bg-slate-950/60 px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-300/50 focus:outline-none disabled:opacity-50';
const labelCls = 'mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-400';
const btnPrimary =
  'inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_8px_24px_-12px_rgba(52,211,153,.7)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0';
const btnQuiet =
  'inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50';

function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong. Try again.';
}

function csvCell(value: string | number | boolean | undefined): string {
  const text = value == null ? '' : String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const ACCOUNT_HINT_KEY = 'cmc-google-account-hint';

export function GoogleClassroomPanel() {
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [connected, setConnected] = useState(false);
  // Remembered across visits so the teacher does not have to retype the
  // school email every session (typing it forces Google's account picker
  // to that account instead of defaulting to a personal Gmail).
  const [accountHint, setAccountHint] = useState(() => {
    try {
      return window.localStorage.getItem(ACCOUNT_HINT_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const [courses, setCourses] = useState<GoogleCourse[]>([]);
  const [courseId, setCourseId] = useState('');
  const [courseWork, setCourseWork] = useState<GoogleCourseWork[]>([]);
  const [courseWorkId, setCourseWorkId] = useState('');
  const [submissions, setSubmissions] = useState<GoogleSubmission[]>([]);
  const [grades, setGrades] = useState<Record<string, string>>({});

  const [kind, setKind] = useState<PostKind>('assignment');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [url, setUrl] = useState(() => (typeof window !== 'undefined' ? window.location.href : ''));
  const [dueDate, setDueDate] = useState('');
  const [maxPoints, setMaxPoints] = useState('');

  const coursesLoadedFor = useRef('');

  // The cmc-google script loads async (only when a client id is configured),
  // so poll briefly until it appears or we can conclude it never will.
  useEffect(() => {
    const check = () => {
      const client = googleClient();
      if (client) {
        setConfigured(client.configured);
        setConnected(client.isConnected());
        setReady(true);
        return true;
      }
      return false;
    };
    if (check()) return;
    // No client id configured at build time ⇒ the loader script is never
    // injected (see loadGoogleClient), so waiting would only delay the
    // zero-setup fallback. Poll only when a script is expected to arrive.
    if (!import.meta.env.VITE_GOOGLE_CLIENT_ID) {
      setReady(true);
      return;
    }
    let attempts = 0;
    const id = window.setInterval(() => {
      attempts += 1;
      if (check() || attempts >= 40) {
        window.clearInterval(id);
        setReady(true);
      }
    }, 150);
    return () => window.clearInterval(id);
  }, []);

  const selectedCourse = courses.find((c) => c.id === courseId);
  const selectedWork = courseWork.find((w) => w.id === courseWorkId);

  const loadCourses = useCallback(async (client: CmcGoogleClient) => {
    const list = await client.classroom.listCourses();
    setCourses(list);
    if (list.length > 0) {
      setCourseId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
    }
    return list;
  }, []);

  // Auto-load classes once connected (fresh token from an earlier click).
  useEffect(() => {
    const client = googleClient();
    if (!client?.configured || !client.isConnected() || coursesLoadedFor.current) return;
    coursesLoadedFor.current = 'auto';
    loadCourses(client).catch((err) => {
      coursesLoadedFor.current = '';
      setError(errorMessage(err));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, configured]);

  const run = useCallback(async (action: string, fn: () => Promise<void>) => {
    setBusy(action);
    setError(null);
    setStatus(null);
    try {
      await fn();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }, []);

  const rememberHint = (value: string) => {
    try {
      window.localStorage.setItem(ACCOUNT_HINT_KEY, value);
    } catch {
      /* storage unavailable (private mode) — the hint just will not persist */
    }
  };

  const sharePage = () => {
    const hint = accountHint.trim();
    if (hint) rememberHint(hint);
    const client = googleClient();
    if (client) {
      client.shareToClassroom(url || window.location.href, title || 'Creative Minds');
    } else {
      const href = `https://classroom.google.com/share?url=${encodeURIComponent(url || window.location.href)}&title=${encodeURIComponent(title || 'Creative Minds')}`;
      window.open(href, '_blank', 'noopener,width=880,height=720');
    }
    // Google's share window always opens under the browser's current
    // account — there is no parameter to force an email — so say how to
    // switch right where the teacher will look for the result.
    setError(null);
    setStatus(
      hint
        ? `Share window opened. If it shows your personal classes, click the profile avatar (top-right) in that window and switch to ${hint}, then choose the class.`
        : 'Share window opened. If it shows the wrong account’s classes, click the profile avatar (top-right) in that window and switch to your school account.',
    );
  };

  const handleConnect = () =>
    run('connect', async () => {
      const client = googleClient();
      if (!client) throw new Error('Google client not loaded.');
      const hint = accountHint.trim();
      if (hint) rememberHint(hint);
      // force: an explicit Connect click must show Google's account picker
      // (pre-selecting the hint) instead of silently reusing a token
      // granted to the browser's default — often personal — account.
      await client.connect({ force: true, ...(hint ? { hint } : {}) });
      setConnected(true);
      coursesLoadedFor.current = 'manual';
      const list = await loadCourses(client);
      setStatus(
        list.length > 0
          ? `Connected. Found ${list.length} active class${list.length === 1 ? '' : 'es'}. If these look like your personal classes, Disconnect, type your school email, then Connect again and pick the school account.`
          : 'Connected, but this Google account teaches no active Classroom classes. If you expected school classes, Disconnect, type your school email, then Connect again and pick the school account.',
      );
    });

  const handleRefreshClasses = () =>
    run('refresh', async () => {
      const client = googleClient();
      if (!client) throw new Error('Google client not loaded.');
      await client.connect();
      coursesLoadedFor.current = 'manual';
      const list = await loadCourses(client);
      setStatus(
        list.length > 0
          ? `Found ${list.length} active class${list.length === 1 ? '' : 'es'}.`
          : 'No active classes on this account. To switch accounts, Disconnect first, then Connect with your school email.',
      );
    });

  const handleDisconnect = () =>
    run('disconnect', async () => {
      await googleClient()?.disconnect();
      setConnected(false);
      coursesLoadedFor.current = '';
      setCourses([]);
      setCourseId('');
      setCourseWork([]);
      setCourseWorkId('');
      setSubmissions([]);
      setStatus('Disconnected from Google in this tab.');
    });

  const handlePost = () =>
    run('post', async () => {
      const client = googleClient();
      if (!client) throw new Error('Google client not loaded.');
      if (!courseId) throw new Error('Connect Google and choose a class first.');
      await client.connect();
      const cleanUrl = url.trim() || undefined;
      let link: string | undefined;
      if (kind === 'assignment') {
        if (!title.trim()) throw new Error('Give the assignment a title.');
        const points = maxPoints.trim() === '' ? undefined : Number(maxPoints);
        if (points !== undefined && (!Number.isFinite(points) || points < 0)) {
          throw new Error('Max points must be a number of 0 or more.');
        }
        const created = await client.classroom.postAssignment({
          courseId,
          title: title.trim(),
          description: description.trim(),
          url: cleanUrl,
          dueDate: dueDate || undefined,
          maxPoints: points,
        });
        link = created.alternateLink;
        setStatus('Assignment posted to Classroom.');
      } else if (kind === 'announcement') {
        const text = [title.trim(), description.trim()].filter(Boolean).join('\n\n');
        if (!text) throw new Error('Write something for the announcement.');
        const created = await client.classroom.postAnnouncement({ courseId, text, url: cleanUrl });
        link = (created as { alternateLink?: string }).alternateLink;
        setStatus('Announcement posted to Classroom.');
      } else {
        if (!title.trim()) throw new Error('Give the material a title.');
        const created = await client.classroom.postMaterial({
          courseId,
          title: title.trim(),
          description: description.trim(),
          url: cleanUrl,
        });
        link = (created as { alternateLink?: string }).alternateLink;
        setStatus('Material posted to Classroom.');
      }
      if (link) setStatus((prev) => `${prev ?? ''} Open: ${link}`);
      // Refresh the assignment list so the new one can receive grades.
      try {
        const work = await client.classroom.listCourseWork({ courseId });
        setCourseWork(work);
      } catch {
        /* the post itself succeeded; listing is best-effort */
      }
    });

  const handleLoadCourseWork = () =>
    run('loadwork', async () => {
      const client = googleClient();
      if (!client || !courseId) throw new Error('Choose a class first.');
      await client.connect();
      const work = await client.classroom.listCourseWork({ courseId });
      setCourseWork(work);
      setCourseWorkId((prev) => (prev && work.some((w) => w.id === prev) ? prev : work[0]?.id ?? ''));
      setSubmissions([]);
      setStatus(work.length > 0 ? `${work.length} assignment(s) loaded.` : 'No assignments found in this class yet.');
    });

  const handleLoadSubmissions = () =>
    run('loadsubs', async () => {
      const client = googleClient();
      if (!client || !courseId || !courseWorkId) throw new Error('Choose a class and an assignment first.');
      await client.connect();
      const subs = await client.classroom.listSubmissions({ courseId, courseWorkId });
      setSubmissions(subs);
      setGrades((prev) => {
        const next = { ...prev };
        for (const sub of subs) {
          if (next[sub.id] == null) {
            const current = sub.assignedGrade ?? sub.draftGrade;
            next[sub.id] = current != null ? String(current) : '';
          }
        }
        return next;
      });
      setStatus(subs.length > 0 ? `${subs.length} submission(s) loaded.` : 'No submissions yet for this assignment.');
    });

  const handlePushGrade = (sub: GoogleSubmission) =>
    run(`grade:${sub.id}`, async () => {
      const client = googleClient();
      if (!client || !courseId || !courseWorkId) throw new Error('Choose a class and an assignment first.');
      const grade = Number(grades[sub.id]);
      if (grades[sub.id] == null || grades[sub.id] === '' || !Number.isFinite(grade) || grade < 0) {
        throw new Error('Enter a grade of 0 or more first.');
      }
      const max = selectedWork?.maxPoints;
      if (max != null && grade > max) throw new Error(`Grade cannot be higher than ${max}.`);
      await client.connect();
      const updated = await client.classroom.setGrade({ courseId, courseWorkId, submissionId: sub.id, grade });
      setSubmissions((prev) => prev.map((s) => (s.id === sub.id ? { ...s, ...updated } : s)));
      setStatus(`Grade ${grade} pushed to Classroom.`);
    });

  const handleSaveCsv = () =>
    run('csv', async () => {
      const client = googleClient();
      if (!client || submissions.length === 0) throw new Error('Load submissions first.');
      await client.connect();
      const rows: Array<Array<string | number | boolean | undefined>> = [
        ['submissionId', 'studentUserId', 'state', 'grade', 'late'],
      ];
      for (const sub of submissions) {
        rows.push([
          sub.id,
          sub.userId ?? '',
          sub.state ?? '',
          sub.assignedGrade ?? sub.draftGrade ?? '',
          sub.late ? 'TRUE' : 'FALSE',
        ]);
      }
      const csv = rows.map((r) => r.map(csvCell).join(',')).join('\n');
      const file = await client.drive.saveCsvAsSheet({
        name: `${selectedCourse?.name ?? 'Class'} — ${selectedWork?.title ?? 'submissions'}`,
        csv,
      });
      setStatus(file.webViewLink ? `Saved to Drive: ${file.webViewLink}` : 'Saved to Drive.');
    });

  const badge = !ready
    ? 'Loading…'
    : !configured
      ? 'Share only'
      : connected
        ? 'Connected'
        : 'Not connected';
  const badgeCls = !ready
    ? 'border-white/15 bg-white/5 text-slate-300'
    : !configured
      ? 'border-white/15 bg-white/5 text-slate-300'
      : connected
        ? 'border-emerald-200/25 bg-emerald-200/10 text-emerald-200'
        : 'border-amber-200/25 bg-amber-200/10 text-amber-200';

  return (
    <article className="relative overflow-hidden rounded-2xl border border-emerald-200/20 bg-gradient-to-br from-emerald-400/[0.08] via-slate-900/90 to-teal-500/[0.06] p-5 shadow-[0_16px_50px_-40px_rgba(52,211,153,.55)]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-emerald-200/25 bg-emerald-200/10 text-emerald-200">
            <GraduationCap className="h-4.5 w-4.5" />
          </span>
          <div>
            <span className="font-[var(--font-display)] text-base font-bold tracking-tight text-white">Google Classroom</span>
            <p className="text-[10px] text-slate-500">Post assignments · read submissions · push grades</p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[8px] font-bold tracking-[0.12em] uppercase ${badgeCls}`}>
          {badge}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className={btnQuiet} onClick={sharePage}>
          <Share2 className="h-3.5 w-3.5" /> Share to Classroom
        </button>
        {configured && !connected && (
          <>
            <label className="sr-only" htmlFor="cmc-classroom-account">School Google account email (optional)</label>
            <input
              id="cmc-classroom-account"
              type="email"
              autoComplete="off"
              className="min-w-52 flex-1 rounded-full border border-white/10 bg-slate-950/60 px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-300/50 focus:outline-none"
              placeholder="School Google account (optional) — e.g. name@aii.edu.kh"
              value={accountHint}
              onChange={(e) => setAccountHint(e.target.value)}
            />
            <button type="button" className={btnPrimary} onClick={() => void handleConnect()} disabled={busy !== null}>
              {busy === 'connect' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Connect Google Classroom
            </button>
          </>
        )}
        {configured && connected && (
          <button type="button" className={btnQuiet} onClick={() => void handleDisconnect()} disabled={busy !== null}>
            Disconnect
          </button>
        )}
      </div>

      {!ready && <p className="mt-3 text-xs text-slate-400">Checking Google setup…</p>}

      {ready && !configured && (
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          Full Classroom connect (post assignments, push grades) needs one setup value:{' '}
          <code className="text-slate-200">VITE_GOOGLE_CLIENT_ID</code>. Until then, use{" "}
          <strong className="text-slate-200">Share to Classroom</strong> above — it works with no setup.
          See <em>docs/google-classroom-drive.md</em> in the repo for the 10-minute runbook.
        </p>
      )}

      {configured && (
        <div className="mt-4 space-y-4">
          <div>
            <label className={labelCls} htmlFor="cmc-classroom-course">Class</label>
            <div className="flex flex-wrap items-center gap-2">
              <select
                id="cmc-classroom-course"
                className={`${inputCls} max-w-sm`}
                value={courseId}
                disabled={!connected || busy !== null}
                onChange={(e) => {
                  setCourseId(e.target.value);
                  setCourseWork([]);
                  setCourseWorkId('');
                  setSubmissions([]);
                }}
              >
                <option value="">{connected ? (courses.length > 0 ? 'Choose a class…' : 'No active classes found') : 'Connect Google first'}</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}{course.section ? ` · ${course.section}` : ''}
                  </option>
                ))}
              </select>
              <button type="button" className={btnQuiet} onClick={() => void handleRefreshClasses()} disabled={busy !== null}>
                {busy === 'refresh' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Refresh classes
              </button>
            </div>
          </div>

          <fieldset disabled={!connected || busy !== null} className="space-y-3 rounded-xl border border-white/10 bg-slate-950/40 p-3.5">
            <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Post to Classroom</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls} htmlFor="cmc-classroom-kind">Type</label>
                <select id="cmc-classroom-kind" className={inputCls} value={kind} onChange={(e) => setKind(e.target.value as PostKind)}>
                  <option value="assignment">Assignment</option>
                  <option value="announcement">Announcement</option>
                  <option value="material">Material</option>
                </select>
              </div>
              <div>
                <label className={labelCls} htmlFor="cmc-classroom-title">Title</label>
                <input id="cmc-classroom-title" className={inputCls} placeholder="e.g. Brain Lounge · Word Creator" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
            </div>
            <div>
              <label className={labelCls} htmlFor="cmc-classroom-desc">Description</label>
              <textarea id="cmc-classroom-desc" className={inputCls} rows={3} placeholder="What should students do? (optional)" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div>
              <label className={labelCls} htmlFor="cmc-classroom-url">Link to post</label>
              <input id="cmc-classroom-url" type="url" className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} />
            </div>
            {kind === 'assignment' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="cmc-classroom-due">Due date (optional)</label>
                  <input id="cmc-classroom-due" type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
                </div>
                <div>
                  <label className={labelCls} htmlFor="cmc-classroom-points">Max points (optional)</label>
                  <input id="cmc-classroom-points" type="number" min="0" step="any" className={inputCls} placeholder="10" value={maxPoints} onChange={(e) => setMaxPoints(e.target.value)} />
                </div>
              </div>
            )}
            <button type="button" className={btnPrimary} onClick={() => void handlePost()} disabled={!courseId}>
              {busy === 'post' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
              Post to Classroom
            </button>
          </fieldset>

          <fieldset disabled={!connected || busy !== null} className="space-y-3 rounded-xl border border-white/10 bg-slate-950/40 p-3.5">
            <legend className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">Submissions &amp; grades</legend>
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-52 flex-1">
                <label className={labelCls} htmlFor="cmc-classroom-work">Assignment</label>
                <select
                  id="cmc-classroom-work"
                  className={inputCls}
                  value={courseWorkId}
                  onChange={(e) => {
                    setCourseWorkId(e.target.value);
                    setSubmissions([]);
                  }}
                >
                  <option value="">{courseWork.length > 0 ? 'Choose an assignment…' : 'Load assignments first'}</option>
                  {courseWork.map((work) => (
                    <option key={work.id} value={work.id}>
                      {work.title || 'Untitled'}{work.maxPoints != null ? ` · ${work.maxPoints} pts` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <button type="button" className={btnQuiet} onClick={() => void handleLoadCourseWork()} disabled={!courseId}>
                {busy === 'loadwork' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Load assignments
              </button>
              <button type="button" className={btnQuiet} onClick={() => void handleLoadSubmissions()} disabled={!courseWorkId}>
                {busy === 'loadsubs' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                Load submissions
              </button>
            </div>

            {submissions.length > 0 && (
              <div className="space-y-2">
                {submissions.map((sub) => (
                  <div key={sub.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-white/8 bg-white/[0.03] px-3 py-2">
                    <span className="min-w-40 flex-1 text-xs text-slate-200">
                      Student <span className="font-mono text-slate-400">…{sub.userId ? sub.userId.slice(-6) : 'unknown'}</span>
                      {' · '}{sub.state ?? '—'}
                      {sub.late ? <span className="ml-1 font-bold text-amber-300">LATE</span> : null}
                    </span>
                    <label className="sr-only" htmlFor={`cmc-grade-${sub.id}`}>Grade for submission {sub.id}</label>
                    <input
                      id={`cmc-grade-${sub.id}`}
                      type="number"
                      min="0"
                      step="any"
                      className="w-24 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 py-1.5 text-sm text-slate-100 focus:border-emerald-300/50 focus:outline-none"
                      placeholder={selectedWork?.maxPoints != null ? `/${selectedWork.maxPoints}` : 'Grade'}
                      value={grades[sub.id] ?? ''}
                      onChange={(e) => setGrades((prev) => ({ ...prev, [sub.id]: e.target.value }))}
                    />
                    <button
                      type="button"
                      className={btnPrimary}
                      onClick={() => void handlePushGrade(sub)}
                      disabled={busy !== null || (grades[sub.id] ?? '') === ''}
                    >
                      {busy === `grade:${sub.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                      Push grade
                    </button>
                  </div>
                ))}
                <button type="button" className={btnQuiet} onClick={() => void handleSaveCsv()}>
                  {busy === 'csv' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  Save submissions CSV to Drive
                </button>
              </div>
            )}
          </fieldset>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-3 rounded-lg border border-red-300/25 bg-red-500/10 px-3 py-2 text-xs leading-relaxed text-red-200">
          {error}
        </p>
      )}
      {status && !error && (
        <p aria-live="polite" className="mt-3 rounded-lg border border-emerald-300/25 bg-emerald-500/10 px-3 py-2 text-xs leading-relaxed text-emerald-200">
          {status}
        </p>
      )}
    </article>
  );
}
