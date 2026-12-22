// Private bi-weekly tests — Firestore data layer (REST transport).
//
// Same transport philosophy as assessmentDb.ts: the Firebase SDK's persisted
// session is fragile on iOS (ITP eviction), while the localStorage token +
// securetoken refresh grant used by every drill page keeps working. All calls
// run as the signed-in teacher (getValidIdToken) and are authorized by the
// test_* blocks in firestore.rules:
//
//   biweekly_tests/{testId}        public shell metadata (no answers)
//   test_keys/{testId}             legacy answer key — owner teacher only
//   private_test_keys/{assignmentId} Week 5 answer key + answer-free payload pair
//   test_assignments/{id}          test + class + window
//   test_submissions/{a}__{uid}    raw student answers (student create-once)
//   test_scores/{a}__{uid}         computed scores — owner teacher only
//   teachers/{uid}                 append-only teacher allowlist
//
// PRIVACY MODEL (Nov 2026): every submission/score/key doc carries the
// owning teacher's uid, stamped at write time. The security rules only let
// THAT teacher list/read them, so results are handed to students by their
// own teacher — never to other teachers or the public. List queries
// therefore MUST filter teacherUid == auth.uid (the rules engine rejects
// unconstrained queries rather than leaking rows).
//
// Grading itself lives in biweeklyGrading.ts and runs in the browser on the
// teacher's device; scores are cached into test_scores so reopening the
// dashboard is instant.

import { decodeIdTokenClaims, getProjectId, getValidIdToken } from './firebaseAuth';
import type { GradeResult, SkillResult, TestKey } from './biweeklyGrading';
import {
  PRIVATE_ASSIGNMENT_SETUP_STAGE,
  type PrivateStoredTestKey,
  type PrivateTestPayload,
} from './privateTestDelivery';

const BASE = `https://firestore.googleapis.com/v1/projects/${getProjectId()}/databases/(default)/documents`;

export class RestError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function fsCall<T = Record<string, unknown>>(path: string, init?: RequestInit): Promise<T> {
  const token = await getValidIdToken();
  if (!token) {
    throw new RestError(401, 'Your session has expired — sign in again to continue.');
  }
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      ...init,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new RestError(0, 'Network unreachable — check the connection and try again.');
  }
  if (res.status === 404 && init?.method !== 'DELETE') {
    // Callers use 404 as "does not exist yet" (key install, registration).
    const err = new RestError(404, 'Not found');
    throw err;
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}) as { error?: { message?: string } });
    if (res.status === 429) {
      throw new RestError(429, 'Firestore daily quota reached — reads and writes pause until the free-tier quota resets (around 2:00 PM Cambodia time). Try again after the reset.');
    }
    throw new RestError(res.status, body?.error?.message || `Firestore request failed (HTTP ${res.status})`);
  }
  return res.json() as Promise<T>;
}

// ── REST value coding ────────────────────────────────────────────────

type FsValue = Record<string, unknown>;
type FsFields = Record<string, FsValue>;

export function enc(value: unknown): FsValue {
  if (typeof value === 'number') return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  if (typeof value === 'boolean') return { booleanValue: value };
  if (value === null || value === undefined) return { nullValue: null };
  if (value instanceof Date) return { timestampValue: value.toISOString() };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(enc) } };
  if (typeof value === 'object') {
    const fields: FsFields = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) fields[k] = enc(v);
    return { mapValue: { fields } };
  }
  return { stringValue: String(value) };
}

function encMap(record: Record<string, unknown>): FsFields {
  const fields: FsFields = {};
  for (const [k, v] of Object.entries(record)) fields[k] = enc(v);
  return fields;
}

function dec(v: FsValue | undefined): unknown {
  if (!v) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('booleanValue' in v) return v.booleanValue;
  if ('timestampValue' in v) return v.timestampValue;
  if ('nullValue' in v) return null;
  if ('arrayValue' in v) return ((v.arrayValue as { values?: FsValue[] }).values ?? []).map(dec);
  if ('mapValue' in v) return decFields((v.mapValue as { fields?: FsFields }).fields ?? {});
  return null;
}

function decFields(fields: FsFields): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) out[k] = dec(v);
  return out;
}

const docIdOf = (name: string): string => name.split('/').pop() ?? '';

function decodeDoc(doc: { name: string; fields?: FsFields }): Record<string, unknown> & { id: string } {
  return { id: docIdOf(doc.name), ...decFields(doc.fields ?? {}) };
}

/** Firestore runQuery helper — returns decoded docs (missing ids skipped). */
async function runQuery(collectionId: string, query: Record<string, unknown>): Promise<Array<Record<string, unknown> & { id: string }>> {
  // The REST endpoint answers with a TOP-LEVEL JSON ARRAY of RunQueryResponse
  // rows ({ document, readTime } — plus readTime-only markers for skipped
  // results). Reading `.Array` off an array is always undefined, which used to
  // silently discard EVERY result: the assignments list stayed "None yet"
  // forever even though creates succeeded.
  type Row = { document?: { name: string; fields?: FsFields } };
  const res = await fsCall<Array<Row> | { Array?: Row[] }>(
    `:runQuery`,
    { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId, allDescendants: false }], ...query } }) },
  );
  const rows: Row[] = Array.isArray(res) ? res : (res.Array ?? []);
  return rows.filter((row) => row?.document).map((row) => decodeDoc(row.document!));
}

const fieldFilter = (field: string, op: string, value: unknown) => ({
  where: { fieldFilter: { field: { fieldPath: field }, op, value: enc(value) } },
});

/** AND-composite of field filters (equality-only conjunctions run on the
 *  automatic single-field indexes — no console index setup needed). */
function andFilters(...filters: ReturnType<typeof fieldFilter>[]): { where: Record<string, unknown> } {
  if (filters.length === 1) return filters[0];
  return {
    where: {
      compositeFilter: {
        op: 'AND',
        filters: filters.map((f) => f.where),
      },
    },
  };
}

// ── Types ────────────────────────────────────────────────────────────

export interface AssignmentDoc {
  id: string;
  testId: string;
  title: string;
  classId: string;
  className: string;
  teacherUid: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  /** Answer-free questions, delivered only after the assignment read rules
   *  authorize the teacher or enrolled student. Never store the key here. */
  questionPayload?: PrivateTestPayload;
  questionCount?: number;
  createdAt: string;
}

export interface SubmissionDoc {
  id: string;
  assignmentId: string;
  testId: string;
  classId: string;
  teacherUid: string;
  studentUid: string;
  studentName: string;
  status: string;
  answers: Record<string, string>;
  integrity: Record<string, number>;
  startedAt: string | null;
  submittedAt: string;
}

export interface IntegrityFlagSummary { total: number; label: string }

/** Human summary of a submission's integrity counters. The Test Security
 *  module in cmc-shared.js merges screenshots/copies/contextMenus and the
 *  securityStrikes total into the same integrity map the engines already
 *  used for fsExits/blurs. Prefer the recorded strike total when present
 *  (it is deduped across event kinds); otherwise sum the known counters.
 *  Unknown keys are ignored so older submissions (fsExits/blurs only) keep
 *  their historical flag count. */
export function integrityFlagSummary(
  integrity: Record<string, unknown> | null | undefined,
): IntegrityFlagSummary {
  const bag = integrity ?? {};
  const num = (key: string): number => {
    const value = bag[key];
    return typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0;
  };
  const parts: string[] = [];
  const add = (count: number, label: string) => {
    if (count > 0) parts.push(`${count} ${label}${count === 1 ? '' : 's'}`);
  };
  add(num('screenshots'), 'screenshot attempt');
  add(num('copies'), 'copy/paste attempt');
  add(num('contextMenus'), 'right-click attempt');
  add(num('blurs'), 'window switch');
  add(num('fsExits'), 'fullscreen exit');
  const strikes = num('securityStrikes');
  const counted = num('screenshots') + num('copies') + num('contextMenus') + num('blurs') + num('fsExits');
  return {
    total: strikes > 0 ? strikes : counted,
    label: parts.length > 0 ? parts.join(' · ') : 'No violations recorded',
  };
}

export interface ScoreDoc {
  id: string;
  assignmentId: string;
  testId: string;
  studentUid: string;
  studentName: string;
  correctCount: number;
  totalCount: number;
  scorePct: number;
  perSkill: SkillResult[];
  missed: number[];
  gradedAt: string;
}

// ── Teacher registration (allowlist) ─────────────────────────────────

/** True when the caller already has an entry in the `teachers/{uid}`
 *  allowlist. SECURITY (Nov 2026): the allowlist is owner-seeded — the
 *  rules no longer let accounts self-register, so the create attempt below
 *  only succeeds for the site-owner admin and otherwise reports false.
 *  New teachers are approved by the owner in the Admin panel
 *  (site_config/teacher_access approvedUids) or seeded into teachers/. */
export async function ensureTeacherRegistration(): Promise<boolean> {
  const token = await getValidIdToken();
  if (!token) throw new RestError(401, 'Sign in first.');
  const res = await fetch(`${BASE}/teachers/${getValidUid(token)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.ok) return true;
  if (res.status !== 404) {
    const body = await res.json().catch(() => ({}) as { error?: { message?: string } });
    throw new RestError(res.status, body?.error?.message || 'Teacher registration lookup failed.');
  }
  // 404 → not registered yet. Create the allowlist entry.
  try {
    await fsCall(`/teachers?documentId=${getValidUid(token)}`, {
      method: 'POST',
      body: JSON.stringify({ fields: { registeredAt: enc(new Date().toISOString()) } }),
    });
    return true;
  } catch (err) {
    if (err instanceof RestError && (err.status === 403 || err.status === 401)) return false;
    throw err;
  }
}

function getValidUid(token: string): string {
  // Firebase ID tokens are JWTs; the uid is the "user_id" (or legacy "sub")
  // claim. Use the shared decoder so unpadded/base64url payloads work too.
  const claims = decodeIdTokenClaims(token);
  return String(claims.user_id || claims.sub || '');
}

/** The uid the REST transport (and therefore the security rules) actually
 *  sees for the current session. The dashboard can resolve a teacher's id
 *  from a DIFFERENT auth path (Supabase member flow vs the Firebase teacher
 *  pass) — but every test_* rule checks `teacherUid == request.auth.uid`
 *  against THIS token's uid, so writes must carry it. Returns null when no
 *  Firebase session exists. */
export async function getRestAuthUid(): Promise<string | null> {
  const token = await getValidIdToken();
  if (!token) return null;
  return getValidUid(token) || null;
}

// ── Test shell metadata + keys ───────────────────────────────────────

export async function putTestMeta(test: { testId: string; title: string; questionCount: number; groups: { id: string; title: string }[] }): Promise<void> {
  // PATCH the DOCUMENT path directly. (?documentId= is only valid on POST-to-
  // collection create; passing it on PATCH is rejected with HTTP 400
  // "Unknown name 'documentId'" before rules even run.)
  await fsCall(`/biweekly_tests/${encodeURIComponent(test.testId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encMap({ ...test, updatedAt: new Date().toISOString() }) }),
  });
}

export async function getTestKey(testId: string): Promise<TestKey | null> {
  try {
    const doc = await fsCall<{ name: string; fields?: FsFields }>(`/test_keys/${encodeURIComponent(testId)}`);
    return decFields(doc.fields ?? {}) as unknown as TestKey;
  } catch (err) {
    if (err instanceof RestError && err.status === 404) return null;
    throw err;
  }
}

/** Install/refresh the answer key. `teacherUid` (the REST-session uid) is
 *  stamped onto the doc so the rules can make the key owner-private —
 *  another verified teacher can neither read nor overwrite it. */
export async function putTestKey(key: TestKey, teacherUid: string): Promise<void> {
  await fsCall(`/test_keys/${encodeURIComponent(key.testId)}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encMap({ ...key, teacherUid } as unknown as Record<string, unknown>) }),
  });
}

/**
 * Private-assignment keys live beside the assignment, not in the legacy
 * test_keys/{testId} slot. A drill can be assigned by several teachers, and
 * each assignment must keep the key that was uploaded with its own payload.
 * The document id is the assignment id; the rules additionally pin both the
 * assignment id and teacher uid inside the document.
 */
export async function putPrivateTestKey(
  key: TestKey,
  teacherUid: string,
  assignmentId: string,
  payload: PrivateTestPayload,
): Promise<void> {
  if (!/^[A-Za-z0-9_-]+$/.test(assignmentId)) throw new RestError(400, 'Invalid private assignment id.');
  if (key.testId !== payload.testId) throw new RestError(400, 'The answer key and question payload have different testId values.');
  const stored = {
    ...key,
    // Keep the full payload groups in the key as well as the payload snapshot;
    // Firestore uses exact equality to enforce the server-side pairing.
    groups: payload.groups,
    assignmentId,
    teacherUid,
    questionPayload: payload,
  };
  const documentPath = `/private_test_keys/${encodeURIComponent(assignmentId)}`;
  const bodyFor = (setupStage: number) => JSON.stringify({
    fields: encMap({ ...stored, setupStage } as unknown as Record<string, unknown>),
  });
  let created = false;
  try {
    // A random assignment id makes this a create, not an overwrite of an
    // existing key. Subsequent writes change only setupStage, as required by
    // the rules' expression-budget-safe validation protocol.
    await fsCall(`/private_test_keys?documentId=${encodeURIComponent(assignmentId)}`, {
      method: 'POST',
      body: bodyFor(1),
    });
    created = true;
    for (let setupStage = 2; setupStage <= PRIVATE_ASSIGNMENT_SETUP_STAGE; setupStage += 1) {
      await fsCall(documentPath, { method: 'PATCH', body: bodyFor(setupStage) });
    }
  } catch (error) {
    if (created) {
      try { await deletePrivateTestKey(assignmentId); } catch { /* best-effort orphan cleanup */ }
    }
    throw error;
  }
}

export async function getPrivateTestKey(assignmentId: string, teacherUid: string): Promise<PrivateStoredTestKey | null> {
  try {
    const doc = await fsCall<{ name: string; fields?: FsFields }>(`/private_test_keys/${encodeURIComponent(assignmentId)}`);
    const data = decFields(doc.fields ?? {});
    if (data.assignmentId !== assignmentId || data.teacherUid !== teacherUid) return null;
    return data as unknown as PrivateStoredTestKey;
  } catch (err) {
    if (err instanceof RestError && err.status === 404) return null;
    throw err;
  }
}

/** Remove an orphan key only when assignment creation failed before an
 *  assignment exists. Firestore rules independently enforce this condition. */
export async function deletePrivateTestKey(assignmentId: string): Promise<void> {
  await fsCall(`/private_test_keys/${encodeURIComponent(assignmentId)}`, { method: 'DELETE' });
}

// ── Assignments ──────────────────────────────────────────────────────

export async function listAssignments(teacherUid: string): Promise<AssignmentDoc[]> {
  // Equality-only query: Firestore's automatic single-field index covers it.
  // (A where+orderBy pair would require a manually created composite index —
  // sort client-side instead so the panel works with zero console setup.)
  const docs = await runQuery('test_assignments', {
    ...fieldFilter('teacherUid', 'EQUAL', teacherUid),
    limit: 50,
  });
  return (docs as unknown as AssignmentDoc[]).sort((a, b) =>
    (b.createdAt || '').localeCompare(a.createdAt || ''),
  );
}

export async function createAssignment(input: {
  /** Optional caller-generated id, used to pair a private key with this exact
   *  assignment before the first student link is shared. */
  assignmentId?: string;
  testId: string;
  title: string;
  classId: string;
  className: string;
  teacherUid: string;
  opensAt: string;
  closesAt: string;
  durationMinutes: number;
  /** Answer-free payload for private assignment delivery. The separate
   *  private_test_keys document remains the only place answer material is stored;
   *  it also carries an exact answer-free payload snapshot for pairing. */
  questionPayload?: PrivateTestPayload;
  questionCount?: number;
}): Promise<AssignmentDoc> {
  const { questionPayload, questionCount, assignmentId, ...assignmentFields } = input;
  if (assignmentId && !/^[A-Za-z0-9_-]+$/.test(assignmentId)) throw new RestError(400, 'Invalid assignment id.');
  const doc = await fsCall<{ name: string; fields?: FsFields }>(`/test_assignments${assignmentId ? `?documentId=${encodeURIComponent(assignmentId)}` : ''}`, {
    method: 'POST',
    // opensAt/closesAt MUST be stored as real timestamps (not ISO strings):
    // the submission rules compare them against request.time, and a string-vs-
    // timestamp comparison in rules CEL is a type error → always false → every
    // student submission would be rejected with 403.
    body: JSON.stringify({ fields: encMap({
      ...assignmentFields,
      ...(questionPayload ? {
        questionPayload,
        questionCount: questionCount ?? questionPayload.questions.length,
      } : {}),
      opensAt: new Date(input.opensAt),
      closesAt: new Date(input.closesAt),
      createdAt: new Date().toISOString(),
    }) }),
  });
  return decodeDoc(doc) as unknown as AssignmentDoc;
}

export async function updateAssignmentWindow(id: string, opensAt: string, closesAt: string): Promise<void> {
  await fsCall(`/test_assignments/${encodeURIComponent(id)}?updateMask.fieldPaths=opensAt&updateMask.fieldPaths=closesAt`, {
    method: 'PATCH',
    // Timestamps, not strings — see createAssignment (rules compare these
    // against request.time). The mask is essential: without it a PATCH can
    // replace the rest of the assignment and remove its private payload.
    body: JSON.stringify({ fields: { opensAt: enc(new Date(opensAt)), closesAt: enc(new Date(closesAt)) } }),
  });
}

export async function deleteAssignment(id: string): Promise<void> {
  await fsCall(`/test_assignments/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

// ── Submissions + scores ─────────────────────────────────────────────

/** Submissions of one assignment FOR the calling teacher. The teacherUid
 *  equality is required by the list rules — without it Firestore rejects
 *  the whole query (403) instead of leaking another teacher's rows. */
export async function listSubmissions(assignmentId: string, teacherUid: string): Promise<SubmissionDoc[]> {
  const docs = await runQuery('test_submissions', {
    ...andFilters(
      fieldFilter('assignmentId', 'EQUAL', assignmentId),
      fieldFilter('teacherUid', 'EQUAL', teacherUid),
    ),
    limit: 200,
  });
  return (docs as unknown as SubmissionDoc[]).sort((a, b) =>
    (a.submittedAt || '').localeCompare(b.submittedAt || ''),
  );
}

/** Owner-filtered like listSubmissions — see the privacy note there. */
export async function listScores(assignmentId: string, teacherUid: string): Promise<ScoreDoc[]> {
  const docs = await runQuery('test_scores', {
    ...andFilters(
      fieldFilter('assignmentId', 'EQUAL', assignmentId),
      fieldFilter('teacherUid', 'EQUAL', teacherUid),
    ),
    limit: 200,
  });
  return docs as unknown as ScoreDoc[];
}

/** Cache one graded submission (score doc id === submission doc id).
 *  `teacherUid` stamps ownership so only that teacher can read the score
 *  back — students get their result from their teacher, nobody else. */
export async function putScore(submission: SubmissionDoc, grade: GradeResult, gradedBy: string, teacherUid: string): Promise<void> {
  const payload: ScoreDoc = {
    id: submission.id,
    assignmentId: submission.assignmentId,
    testId: submission.testId,
    studentUid: submission.studentUid,
    studentName: submission.studentName,
    correctCount: grade.correctCount,
    totalCount: grade.totalCount,
    scorePct: grade.scorePct,
    perSkill: grade.perSkill,
    missed: grade.missed,
    gradedAt: new Date().toISOString(),
  };
  await fsCall(`/test_scores/${encodeURIComponent(submission.id)}`, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encMap({ ...payload, gradedBy, teacherUid }) }),
  });
}

// ── Private invite-test results (Nov 2026) ───────────────────────────
//
// The simple share flow's private pipeline: the dashboard binds the
// teacher's personal invite code to their uid in invite_codes (public-read
// registry, create-once), students submit into invite_attempts stamped with
// that owner, and ONLY the owning teacher can list/read the results back.
// This replaces the old world-readable invite rows in drill_attempts.

export interface InviteAttemptDoc {
  id: string;
  drillSlug: string;
  drillTitle: string;
  studentName: string;
  studentCode: string;
  inviteCode: string;
  scorePct: number | null;
  correctCount: number | null;
  totalCount: number | null;
  durationSeconds: number | null;
  submittedAt: string;
  answers: string;
  inviteMode: boolean;
  integrity: Record<string, unknown>;
  /** Sealed tests (Nov 2026): the student's browser could not grade, so the
   *  stored score fields are placeholders and `sheet` holds the raw answers
   *  (`{"v":1,"a":{questionId:value}}`) for the dashboard to grade. */
  sealed?: boolean;
  sheet?: string;
}

/** Create-once binding of an invite code to its owner. Returns 'ok' when
 *  the code is (or already was) ours, 'taken' when another teacher
 *  registered it first — the caller should generate a fresh code. */
export async function registerInviteCode(code: string, teacherUid: string): Promise<'ok' | 'taken'> {
  try {
    await fsCall(`/invite_codes?documentId=${encodeURIComponent(code)}`, {
      method: 'POST',
      body: JSON.stringify({ fields: encMap({ teacherUid, registeredAt: new Date().toISOString() }) }),
    });
    return 'ok';
  } catch (err) {
    // Already exists — fine when it was registered by THIS teacher.
    if (err instanceof RestError && (err.status === 409 || err.status === 412 || err.status === 400)) {
      try {
        const doc = await fsCall<{ fields?: FsFields }>(`/invite_codes/${encodeURIComponent(code)}`);
        const owner = dec(doc.fields?.teacherUid as FsValue | undefined);
        return owner === teacherUid ? 'ok' : 'taken';
      } catch {
        return 'taken';
      }
    }
    throw err;
  }
}

/** This teacher's invite attempts for one test (drillSlug INCLUDES the
 *  .html extension, e.g. "week3-listening.html"). The teacherUid equality
 *  is required by the list rules — without it Firestore rejects the whole
 *  query (403) instead of leaking another teacher's rows. */
export async function listInviteAttempts(drillSlug: string, teacherUid: string): Promise<InviteAttemptDoc[]> {
  const docs = await runQuery('invite_attempts', {
    ...andFilters(
      fieldFilter('drillSlug', 'EQUAL', drillSlug),
      fieldFilter('teacherUid', 'EQUAL', teacherUid),
    ),
    limit: 200,
  });
  return (docs as unknown as InviteAttemptDoc[]).sort((a, b) =>
    String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')),
  );
}

/** EVERY invite attempt of this teacher, across all tests, newest first —
 *  the feed of the dashboard's score sheet. Same owner filter as above. */
export async function listAllInviteAttempts(teacherUid: string): Promise<InviteAttemptDoc[]> {
  const docs = await runQuery('invite_attempts', {
    ...fieldFilter('teacherUid', 'EQUAL', teacherUid),
    limit: 2000,
  });
  return (docs as unknown as InviteAttemptDoc[]).sort((a, b) =>
    String(b.submittedAt || '').localeCompare(String(a.submittedAt || '')),
  );
}

/** How many invite attempts this teacher has — ONE billed read however
 *  many there are (a Firestore count query). The dashboard's live feed
 *  asks this every few seconds and downloads the list only when the number
 *  has changed, so watching a class finish a test stays inside the free
 *  quota. Throws RestError like the other calls. */
export async function countInviteAttempts(teacherUid: string): Promise<number> {
  type Row = { result?: { aggregateFields?: Record<string, { integerValue?: string }> } };
  const res = await fsCall<Row[] | Row>(':runAggregationQuery', {
    method: 'POST',
    body: JSON.stringify({
      structuredAggregationQuery: {
        structuredQuery: {
          from: [{ collectionId: 'invite_attempts', allDescendants: false }],
          ...fieldFilter('teacherUid', 'EQUAL', teacherUid),
        },
        aggregations: [{ alias: 'n', count: {} }],
      },
    }),
  });
  const row = Array.isArray(res) ? res[0] : res;
  const n = Number(row?.result?.aggregateFields?.n?.integerValue);
  if (!Number.isFinite(n)) throw new RestError(0, 'Unexpected answer to the count query');
  return n;
}

// ── Answer seal (teacher_secrets/answer-seal) ────────────────────────
//
// The public bi-weekly test pages carry their answers ENCRYPTED. The one
// private key that opens them lives in this single document, which the
// rules let verified teachers read (get only — never list) and only the
// site owner write. See src/lib/answerSeal.ts and scripts/seal_tests.mjs.

const SEAL_DOC = '/teacher_secrets/answer-seal';

/** The installed key code, or null when the owner has not installed it yet.
 *  Throws RestError(403) for accounts the rules do not treat as teachers. */
export async function getAnswerSealCode(): Promise<{ code: string; kid: string } | null> {
  try {
    const doc = await fsCall<{ name: string; fields?: FsFields }>(SEAL_DOC);
    const data = decFields(doc.fields ?? {});
    const code = typeof data.key === 'string' ? data.key : '';
    return code ? { code, kid: typeof data.kid === 'string' ? data.kid : '' } : null;
  } catch (err) {
    if (err instanceof RestError && err.status === 404) return null;
    throw err;
  }
}

/** Site owner only (rules: isCmcAdmin). Installs or replaces the key code. */
export async function putAnswerSealCode(code: string, kid: string): Promise<void> {
  await fsCall(SEAL_DOC, {
    method: 'PATCH',
    body: JSON.stringify({ fields: encMap({ key: code, kid, updatedAt: new Date().toISOString() }) }),
  });
}
