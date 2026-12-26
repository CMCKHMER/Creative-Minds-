// Build a legacy `test_keys/{testId}` answer key from the sealed bundle.
//
// Legacy planner tests are graded on the teacher's device against
// test_keys/{testId} (see biweeklyGrading). Those docs were historically
// installed from key files written by scripts/make_private_test.mjs to the
// repo owner's machine — files a teacher using only the dashboard does not
// have. But every practice page ships its answers sealed, and the seal's
// private code already lives in Firestore (teacher_secrets/answer-seal,
// readable by verified teachers), so the teacher's browser can open the
// seal itself and install the key with putTestKey. This module is the pure
// half of that flow: parse the answer-free payload embedded in a generated
// private page, then align the sealed answers onto its questions exactly
// the way the generator built the .key.json files (banks in page order,
// rows aligned per bank, multi-selects sorted, written answers kept raw).

import type { SealPayload } from './answerSeal';
import type { TestKey } from './biweeklyGrading';

export interface PrivateTestPayloadLike {
  testId?: string;
  meta?: { title?: string };
  groups?: Array<{ id: string; title: string }>;
  questions?: Array<{ gid: string; qnum: number; type?: string }>;
}

const PAYLOAD_MARKER = 'window.CMC_PRIVATE_TEST=';

/** Extract and parse the `window.CMC_PRIVATE_TEST={...}` payload from a
 *  generated private page's HTML. Throws when the marker or a well-formed
 *  questions/groups payload is missing. */
export function parsePrivateTestPayload(html: string): PrivateTestPayloadLike {
  const markerAt = html.indexOf(PAYLOAD_MARKER);
  if (markerAt < 0) throw new Error('This page has no embedded private-test payload.');
  const start = html.indexOf('{', markerAt + PAYLOAD_MARKER.length);
  if (start < 0) throw new Error('The private-test payload is malformed.');

  // Brace-scan respecting JSON strings so braces/semicolons inside prompt
  // text cannot truncate the object early.
  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let i = start; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth += 1;
    else if (ch === '}' && (depth -= 1) === 0) { end = i; break; }
  }
  if (end < 0) throw new Error('The private-test payload is malformed.');

  let parsed: unknown;
  try {
    parsed = JSON.parse(html.slice(start, end + 1));
  } catch {
    throw new Error('The private-test payload is not valid JSON.');
  }
  const payload = parsed as PrivateTestPayloadLike;
  if (!Array.isArray(payload.questions) || payload.questions.length === 0
    || !Array.isArray(payload.groups) || payload.groups.length === 0) {
    throw new Error('The private-test payload has no questions or groups.');
  }
  return payload;
}

/** Align a decrypted seal payload onto a private page's questions and
 *  return the TestKey the generator would have written to
 *  ../private-test-keys/<testId>.key.json. Throws when a bank is missing
 *  or short so a mismatched seal can never install a wrong key. */
export function buildTestKeyFromSeal(args: {
  testId: string;
  title: string;
  payload: PrivateTestPayloadLike;
  seal: SealPayload;
}): TestKey {
  const { testId, title, payload, seal } = args;
  const questions = payload.questions ?? [];
  const groups = payload.groups ?? [];
  if (questions.length === 0) throw new Error('The private-test payload has no questions.');

  const nextRow = new Map<string, number>();
  const keyQuestions: TestKey['questions'] = questions.map((q) => {
    const row = nextRow.get(q.gid) ?? 0;
    nextRow.set(q.gid, row + 1);
    const bank = seal.banks?.[q.gid];
    if (!bank || row >= bank.length) {
      throw new Error(`The sealed answer key has no answer for Q${q.qnum} (bank “${q.gid}”, row ${row + 1}). The sealed test and this private page do not match.`);
    }
    const raw = bank[row];
    const written = q.type === 'text';
    return {
      gid: q.gid,
      qnum: q.qnum,
      answer: written ? String(raw) : (Array.isArray(raw) ? raw.map(String).sort().join('|') : String(raw)),
      ...(written ? { type: 'text' as const } : {}),
    };
  });

  return {
    testId,
    title,
    groups: groups.map((g) => ({ id: g.id, title: g.title })),
    questions: keyQuestions,
  };
}
