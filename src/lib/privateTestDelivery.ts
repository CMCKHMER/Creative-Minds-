import type { TestKey, TestKeyGroup } from './biweeklyGrading';

/**
 * Tests in this list are delivered as private assignments, not public pages.
 * Keep the catalog flags in the planner, dashboard and Studio in sync with
 * this list; src/tests/privateTestDelivery.test.ts checks that contract.
 */
export const PRIVATE_ASSIGNMENT_SLUGS = [
  'week5-phrasal-verbs',
  '11a-w5-reduced-clauses',
  '11c-w5-adjective-clauses',
] as const;

/**
 * Every planner drill is delivered as a teacher-built private assignment —
 * none of these slugs may expose a public tests/<slug>.html route (the
 * biweekSchedule contract test and scripts/test_counts.mjs --check enforce
 * the matching files). Two delivery tiers share the same student link shape:
 *
 *  - PRIVATE_ASSIGNMENT_SLUGS (above): the PDF drills whose answer-free
 *    question payload is server-delivered inside the assignment document;
 *    the teacher installs the paired key file per assignment.
 *  - LEGACY_PRIVATE_PAGE_SLUGS (below): drills whose answer-free payload is
 *    embedded in the twin page itself; the assignment document is metadata
 *    only (test, class, window) and grading reads the test_keys/{testId}
 *    document as before.
 *
 * src/tests/privateTestDelivery.test.ts keeps this list in sync with the
 * files on disk, the planner WEEKS flags and test-counts.json.
 */
const LEGACY_PRIVATE_PAGE_SLUGS = [
  '11a-w2-complex-sentences', '11a-w3-paraphrase', '11a-w4-error-identification', '11a-w4-reading',
  '11c-w2-grammar', '11c-w2-grammar-practice', '11c-w3-listening', '11c-w4-reading', '11c-w4-reading-complex', '11c-w5-grammar',
  '9a-w2-orientation', '9a-w3-listening', '9a-w4-grammar', '9a-w5-reading', '9a-w6-listening', '9a-w7-grammar', '9a-w8-reading',
  '9b-w2-grammar', '9b-w3-listening', '9b-w4-reading', '9b-w5-grammar', '9b-w6-listening', '9b-w7-reading', '9b-w8-grammar',
  'business-listening', 'diagnostic', 'grammar', 'inference-listening',
  'isec1-w3-grammar', 'isec1-w4-reading', 'isec1-w6-politeness',
  'isec2-w2-listening', 'isec2-w2-matching', 'isec2-w3-grammar', 'isec2-w3-paraphrase', 'isec2-w4-inference', 'isec2-w4-reading',
  'isec2-w5-grammar', 'isec2-w5-listening', 'isec2-w6-grammar', 'isec2-w6-tone', 'isec2-w7-bionics', 'isec2-w7-reading',
  'isec2-w8-ai', 'isec2-w8-recap',
  'prediction-listening', 'short-conversations', 'structure',
  'week2-grammar', 'week3-listening', 'week4-reading', 'week5-grammar', 'week6-listening', 'week7-reading',
  'week8-mock', 'week8-recap-grammar', 'week8-recap-listening', 'week8-recap-reading',
] as const;

/** Every slug that may carry a private assignment student link. */
export const ALL_PRIVATE_PAGE_SLUGS: readonly string[] = [...PRIVATE_ASSIGNMENT_SLUGS, ...LEGACY_PRIVATE_PAGE_SLUGS].sort();

export function isPrivatePageSlug(value: string): boolean {
  const slug = normalizeSlug(value);
  return ALL_PRIVATE_PAGE_SLUGS.includes(slug);
}

export type PrivateAssignmentSlug = typeof PRIVATE_ASSIGNMENT_SLUGS[number];

/** The three source PDFs each produce one 20-question drill. */
export const PRIVATE_ASSIGNMENT_QUESTION_COUNT = 20;

/** The owner-only key starts at stage 1 and advances once per question. */
export const PRIVATE_ASSIGNMENT_SETUP_STAGE = PRIVATE_ASSIGNMENT_QUESTION_COUNT + 1;

export interface PrivateTestMeta {
  title: string;
  kicker: string;
  icon?: string;
  color?: string;
  instructions?: string;
  transcript?: string;
  audio?: string;
  fields?: string[];
}

export interface PrivateTestGroup extends TestKeyGroup {
  focus?: string;
  dirs?: string;
  passage?: string;
}

export interface PrivateTestQuestion {
  gid: string;
  qnum: number;
  prompt: string;
  choices?: string[];
  type?: 'text';
  multi?: boolean;
}

/** Answer-free student payload. This type deliberately has no answer field. */
export interface PrivateTestPayload {
  testId: string;
  meta: PrivateTestMeta;
  groups: PrivateTestGroup[];
  questions: PrivateTestQuestion[];
}

/** The owner-only Firestore representation. The external .key.json format
 *  deliberately does not include these storage/pairing fields. */
export interface PrivateStoredTestKey extends TestKey {
  assignmentId: string;
  teacherUid: string;
  questionPayload: PrivateTestPayload;
  /** Internal Firestore setup state; never accepted in an uploaded key file. */
  setupStage: number;
}

export function normalizeSlug(value: string): string {
  return value.trim().replace(/\.html$/, '');
}

export function isPrivateAssignmentSlug(value: string): boolean {
  const slug = normalizeSlug(value);
  return (PRIVATE_ASSIGNMENT_SLUGS as readonly string[]).includes(slug);
}

export function testIdForSlug(value: string): string {
  return `biweek-${normalizeSlug(value)}`;
}

export function privateAssignmentPath(value: string, assignmentId: string): string {
  const slug = normalizeSlug(value);
  if (!isPrivatePageSlug(slug)) throw new Error('Only a private-assignment test can have a private student link.');
  if (!/^[A-Za-z0-9_-]+$/.test(slug)) throw new Error('Invalid private test slug.');
  if (!/^[A-Za-z0-9_-]+$/.test(assignmentId)) throw new Error('Invalid assignment id.');
  return `biweek-planner/tests/private/${slug}.html?assignment=${encodeURIComponent(assignmentId)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function fail(message: string): never {
  throw new Error(message);
}

/** Reject answer material anywhere in a student payload, not just at the top. */
export function containsAnswerFields(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false;
  if (Array.isArray(value)) return value.some(containsAnswerFields);
  return Object.entries(value as Record<string, unknown>).some(([key, child]) =>
    /^(answer|answers|answerKey|correctAnswer|correctAnswers|correct|correctOption|correctChoice|solution|solutions|rightAnswer)$/i.test(key) || containsAnswerFields(child));
}

function assertAllowedKeys(value: Record<string, unknown>, allowed: readonly string[], label: string): void {
  const unexpected = Object.keys(value).filter((key) => !allowed.includes(key));
  if (unexpected.length) fail(`${label} contains unsupported field(s): ${unexpected.join(', ')}.`);
}

function optionalString(value: Record<string, unknown>, key: string, label: string): void {
  if (key in value && typeof value[key] !== 'string') fail(`${label}.${key} must be a string.`);
}

const PAYLOAD_KEYS = ['testId', 'meta', 'groups', 'questions'] as const;
const META_KEYS = ['title', 'kicker', 'icon', 'color', 'instructions', 'transcript', 'audio', 'fields'] as const;
const GROUP_KEYS = ['id', 'title', 'focus', 'dirs', 'passage'] as const;
const QUESTION_KEYS = ['gid', 'qnum', 'prompt', 'choices', 'type', 'multi'] as const;
const KEY_KEYS = ['testId', 'title', 'source', 'groups', 'questions', 'generatedAt'] as const;
const STORED_KEY_KEYS = [...KEY_KEYS, 'assignmentId', 'teacherUid', 'questionPayload', 'setupStage'] as const;

/** Validate the external .questions.json file before it is sent to Firestore.
 *  The schema is allow-listed at every level, so an answer cannot be hidden
 *  under a less obvious nested field name. */
export function validatePrivateTestPayload(input: unknown, value: string): PrivateTestPayload {
  const slug = normalizeSlug(value);
  if (!isPrivateAssignmentSlug(slug)) fail(`${slug} is not a private-assignment test.`);
  if (!isRecord(input)) fail('The question file must contain a JSON object.');
  const payload = input;
  if (containsAnswerFields(payload)) fail('Student question payloads must not contain answers or correct-answer fields.');
  assertAllowedKeys(payload, PAYLOAD_KEYS, 'Question payload');
  if (payload.testId !== testIdForSlug(slug)) fail(`Question testId must be ${testIdForSlug(slug)}.`);

  if (!isRecord(payload.meta)) fail('Question metadata must be an object.');
  const meta = payload.meta;
  assertAllowedKeys(meta, META_KEYS, 'Question metadata');
  if (typeof meta.title !== 'string' || !meta.title.trim() || meta.title.length > 200
      || typeof meta.kicker !== 'string' || !meta.kicker.trim() || meta.kicker.length > 200) {
    fail('Question metadata must include a title and kicker of at most 200 characters.');
  }
  for (const key of ['icon', 'color', 'instructions', 'transcript', 'audio'] as const) optionalString(meta, key, 'Question metadata');
  if ('fields' in meta && (!Array.isArray(meta.fields) || meta.fields.some((field) => typeof field !== 'string'))) {
    fail('Question metadata fields must be an array of strings.');
  }

  if (!Array.isArray(payload.groups) || payload.groups.length === 0 || payload.groups.length > 50) {
    fail('Question payload must contain between 1 and 50 groups.');
  }
  const groups = payload.groups;
  const groupIds = new Set<string>();
  for (const raw of groups) {
    if (!isRecord(raw)) fail('Each group must be an object.');
    assertAllowedKeys(raw, GROUP_KEYS, 'Question group');
    if (typeof raw.id !== 'string' || !raw.id || raw.id.length > 100
        || typeof raw.title !== 'string' || !raw.title || raw.title.length > 300) {
      fail('Each group needs an id (at most 100 characters) and title (at most 300 characters).');
    }
    if (groupIds.has(raw.id)) fail(`Duplicate group ${raw.id}.`);
    groupIds.add(raw.id);
    for (const key of ['focus', 'dirs', 'passage'] as const) optionalString(raw, key, 'Question group');
  }

  if (!Array.isArray(payload.questions)) fail('Question payload must contain a questions array.');
  const questions = payload.questions;
  if (questions.length !== PRIVATE_ASSIGNMENT_QUESTION_COUNT) {
    fail(`This private Week 5 drill must contain exactly ${PRIVATE_ASSIGNMENT_QUESTION_COUNT} questions.`);
  }
  questions.forEach((raw, index) => {
    if (!isRecord(raw)) fail(`Question ${index + 1} must be an object.`);
    assertAllowedKeys(raw, QUESTION_KEYS, `Question ${index + 1}`);
    if (raw.qnum !== index + 1 || typeof raw.gid !== 'string' || raw.gid.length > 100 || !groupIds.has(raw.gid)) {
      fail(`Question ${index + 1} has an invalid number or group reference.`);
    }
    if (typeof raw.prompt !== 'string' || !raw.prompt.trim() || raw.prompt.length > 10_000) {
      fail(`Question ${index + 1} has no valid prompt.`);
    }
    if ('type' in raw && raw.type !== 'text') fail(`Question ${index + 1} has an unsupported type.`);
    if ('multi' in raw && typeof raw.multi !== 'boolean') fail(`Question ${index + 1} has an invalid multi value.`);
    if (raw.type === 'text' && raw.multi === true) fail(`Question ${index + 1} cannot be both written and multi-select.`);
    if (raw.type !== 'text') {
      if (!Array.isArray(raw.choices) || raw.choices.length < 2 || raw.choices.length > 12
          || raw.choices.some((choice) => typeof choice !== 'string' || choice.length > 10_000)) {
        fail(`Question ${index + 1} needs between 2 and 12 valid choices.`);
      }
    } else if ('choices' in raw && (!Array.isArray(raw.choices)
        || raw.choices.some((choice) => typeof choice !== 'string' || choice.length > 10_000))) {
      fail(`Question ${index + 1} choices must be strings of at most 10,000 characters.`);
    }
  });
  return payload as unknown as PrivateTestPayload;
}

function validPrivateAnswer(answer: unknown): boolean {
  return (typeof answer === 'string' && answer.length > 0 && answer.length <= 10_000)
    || (typeof answer === 'number' && Number.isFinite(answer))
    || (Array.isArray(answer) && answer.length > 0 && answer.length <= 20 && answer.every((part) =>
      (typeof part === 'string' && part.length <= 10_000)
      || (typeof part === 'number' && Number.isFinite(part))));
}

/** Validate the external .key.json file. Answers are allowed only here. */
export function validatePrivateTestKey(input: unknown, value: string, questionCount?: number): TestKey {
  const slug = normalizeSlug(value);
  if (!isPrivateAssignmentSlug(slug)) fail(`${slug} is not a private-assignment test.`);
  if (!isRecord(input)) fail('The answer-key file must contain a JSON object.');
  const key = input;
  assertAllowedKeys(key, KEY_KEYS, 'Answer key');
  if (key.testId !== testIdForSlug(slug)) fail(`Answer-key testId must be ${testIdForSlug(slug)}.`);
  if (typeof key.title !== 'string' || !key.title || key.title.length > 200) fail('Answer key needs a title of at most 200 characters.');
  for (const field of ['source', 'generatedAt'] as const) optionalString(key, field, 'Answer key');
  if (!Array.isArray(key.groups) || key.groups.length === 0 || key.groups.length > 50
      || !Array.isArray(key.questions) || key.questions.length === 0) {
    fail('Answer key needs groups and questions.');
  }
  if (questionCount != null && key.questions.length !== questionCount) fail(`Answer key has ${key.questions.length} questions; expected ${questionCount}.`);
  const groupIds = new Set<string>();
  for (const raw of key.groups) {
    if (!isRecord(raw)) fail('Each answer-key group must be an object.');
    // Stored keys carry the full payload groups so Firestore can compare them
    // exactly. Uploaded keys may use the smaller id/title representation.
    assertAllowedKeys(raw, GROUP_KEYS, 'Answer-key group');
    if (typeof raw.id !== 'string' || !raw.id || raw.id.length > 100
        || typeof raw.title !== 'string' || !raw.title || raw.title.length > 300 || groupIds.has(raw.id)) {
      fail('Answer-key groups need unique ids and valid titles.');
    }
    for (const field of ['focus', 'dirs', 'passage'] as const) optionalString(raw, field, 'Answer-key group');
    groupIds.add(raw.id);
  }
  const questionNumbers = new Set<number>();
  key.questions.forEach((raw, index) => {
    if (!isRecord(raw)) fail('Each answer-key row must be an object.');
    assertAllowedKeys(raw, ['gid', 'qnum', 'answer', 'type'], 'Answer-key question');
    if (typeof raw.gid !== 'string' || raw.gid.length > 100 || !groupIds.has(raw.gid)
        || raw.qnum !== index + 1 || questionNumbers.has(raw.qnum)) {
      fail(`Answer-key question ${index + 1} has an invalid group or number.`);
    }
    questionNumbers.add(raw.qnum);
    if (!Object.prototype.hasOwnProperty.call(raw, 'answer')) fail(`Answer-key question ${index + 1} has no answer.`);
    if (!validPrivateAnswer(raw.answer)) fail(`Answer-key question ${index + 1} has an invalid answer.`);
    if ('type' in raw && raw.type !== 'text') fail(`Answer-key question ${index + 1} has an unsupported type.`);
  });
  return key as unknown as TestKey;
}

/** Validate a key after it has been read from private_test_keys. Storage
 *  ownership and the answer-free payload snapshot are part of this contract;
 *  they are not accepted as fields in an uploaded .key.json file. */
export function validateStoredPrivateTestKey(
  input: unknown,
  value: string,
  assignmentId: string,
  teacherUid: string,
): PrivateStoredTestKey {
  if (!isRecord(input)) fail('The stored answer key must contain a JSON object.');
  assertAllowedKeys(input, STORED_KEY_KEYS, 'Stored answer key');
  const {
    assignmentId: storedAssignmentId,
    teacherUid: storedTeacherUid,
    questionPayload,
    setupStage,
    ...externalKey
  } = input;
  if (storedAssignmentId !== assignmentId) fail('The stored key belongs to a different assignment.');
  if (storedTeacherUid !== teacherUid) fail('The stored key belongs to a different teacher.');
  if (setupStage !== PRIVATE_ASSIGNMENT_SETUP_STAGE) {
    fail(`The stored answer key must be at setup stage ${PRIVATE_ASSIGNMENT_SETUP_STAGE}.`);
  }
  const key = validatePrivateTestKey(externalKey, value, PRIVATE_ASSIGNMENT_QUESTION_COUNT);
  const payload = validatePrivateTestPayload(questionPayload, value);
  validatePrivateTestPair(payload, key);
  return { ...key, assignmentId, teacherUid, questionPayload: payload, setupStage };
}

function canonicalPrivateValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalPrivateValue);
  if (isRecord(value)) {
    return Object.fromEntries(Object.keys(value).sort().map((key) => [key, canonicalPrivateValue(value[key])]));
  }
  return value;
}

/** Compare two decoded payloads without depending on Firestore map key order. */
export function validatePrivateTestPayloadPair(payload: PrivateTestPayload, other: PrivateTestPayload): void {
  if (JSON.stringify(canonicalPrivateValue(payload)) !== JSON.stringify(canonicalPrivateValue(other))) {
    fail('The assignment and stored key contain different question payloads.');
  }
}

/** Check that the answer-free payload and its private key describe the same
 *  test, questions, question kinds, and groups in the same order. */
export function validatePrivateTestPair(payload: PrivateTestPayload, key: TestKey): void {
  if (payload.testId !== key.testId) fail('The question and answer-key files have different testId values.');
  if (payload.questions.length !== key.questions.length) fail('The question and answer-key files have different question counts.');
  payload.questions.forEach((question, index) => {
    const keyQuestion = key.questions[index];
    if (question.gid !== keyQuestion.gid || question.qnum !== keyQuestion.qnum) {
      fail('The question and answer-key files are not aligned question-for-question.');
    }
    if ((question.type === 'text') !== (keyQuestion.type === 'text')) {
      fail('The question and answer-key files disagree about written versus choice questions.');
    }
  });
  if (payload.groups.length !== key.groups.length) fail('The question and answer-key files have different groups.');
  payload.groups.forEach((group, index) => {
    const keyGroup = key.groups[index] as unknown as Record<string, unknown>;
    const payloadGroup = group as unknown as Record<string, unknown>;
    if (group.id !== keyGroup.id || group.title !== keyGroup.title) {
      fail('The question and answer-key files have different groups.');
    }
    // Uploaded keys may omit optional group text; stored keys include it and
    // must then match the payload exactly, including optional metadata.
    for (const field of ['focus', 'dirs', 'passage'] as const) {
      if (field in keyGroup && keyGroup[field] !== payloadGroup[field]) {
        fail(`The question and answer-key files have different ${field} metadata.`);
      }
    }
  });
}
