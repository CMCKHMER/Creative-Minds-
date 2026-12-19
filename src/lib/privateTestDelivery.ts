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

export type PrivateAssignmentSlug = typeof PRIVATE_ASSIGNMENT_SLUGS[number];

/** The three source PDFs each produce one 20-question drill. */
export const PRIVATE_ASSIGNMENT_QUESTION_COUNT = 20;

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
  if (!isPrivateAssignmentSlug(slug)) throw new Error('Only a private-assignment test can have a private student link.');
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
  if (typeof meta.title !== 'string' || !meta.title.trim() || typeof meta.kicker !== 'string' || !meta.kicker.trim()) {
    fail('Question metadata must include a title and kicker.');
  }
  for (const key of ['icon', 'color', 'instructions', 'transcript', 'audio'] as const) optionalString(meta, key, 'Question metadata');
  if ('fields' in meta && (!Array.isArray(meta.fields) || meta.fields.some((field) => typeof field !== 'string'))) {
    fail('Question metadata fields must be an array of strings.');
  }

  if (!Array.isArray(payload.groups) || payload.groups.length === 0) fail('Question payload must contain at least one group.');
  const groups = payload.groups;
  const groupIds = new Set<string>();
  for (const raw of groups) {
    if (!isRecord(raw)) fail('Each group must be an object.');
    assertAllowedKeys(raw, GROUP_KEYS, 'Question group');
    if (typeof raw.id !== 'string' || !raw.id || typeof raw.title !== 'string' || !raw.title) fail('Each group needs an id and title.');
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
    if (raw.qnum !== index + 1 || typeof raw.gid !== 'string' || !groupIds.has(raw.gid)) {
      fail(`Question ${index + 1} has an invalid number or group.`);
    }
    if (typeof raw.prompt !== 'string' || !raw.prompt.trim()) fail(`Question ${index + 1} has no prompt.`);
    if ('type' in raw && raw.type !== 'text') fail(`Question ${index + 1} has an unsupported type.`);
    if ('multi' in raw && typeof raw.multi !== 'boolean') fail(`Question ${index + 1} has an invalid multi value.`);
    if (raw.type === 'text' && raw.multi === true) fail(`Question ${index + 1} cannot be both written and multi-select.`);
    if (raw.type !== 'text') {
      if (!Array.isArray(raw.choices) || raw.choices.length < 2 || raw.choices.some((choice) => typeof choice !== 'string')) {
        fail(`Question ${index + 1} needs at least two choices.`);
      }
    } else if ('choices' in raw && (!Array.isArray(raw.choices) || raw.choices.some((choice) => typeof choice !== 'string'))) {
      fail(`Question ${index + 1} choices must be strings.`);
    }
  });
  return payload as unknown as PrivateTestPayload;
}

/** Validate the external .key.json file. Answers are allowed only here. */
export function validatePrivateTestKey(input: unknown, value: string, questionCount?: number): TestKey {
  const slug = normalizeSlug(value);
  if (!isPrivateAssignmentSlug(slug)) fail(`${slug} is not a private-assignment test.`);
  if (!isRecord(input)) fail('The answer-key file must contain a JSON object.');
  const key = input;
  assertAllowedKeys(key, ['testId', 'title', 'source', 'groups', 'questions', 'generatedAt'], 'Answer key');
  if (key.testId !== testIdForSlug(slug)) fail(`Answer-key testId must be ${testIdForSlug(slug)}.`);
  if (typeof key.title !== 'string' || !key.title) fail('Answer key needs a title.');
  for (const field of ['source', 'generatedAt'] as const) optionalString(key, field, 'Answer key');
  if (!Array.isArray(key.groups) || key.groups.length === 0 || !Array.isArray(key.questions) || key.questions.length === 0) {
    fail('Answer key needs groups and questions.');
  }
  if (questionCount != null && key.questions.length !== questionCount) fail(`Answer key has ${key.questions.length} questions; expected ${questionCount}.`);
  const groupIds = new Set<string>();
  for (const raw of key.groups) {
    if (!isRecord(raw)) fail('Each answer-key group must be an object.');
    assertAllowedKeys(raw, ['id', 'title'], 'Answer-key group');
    if (typeof raw.id !== 'string' || !raw.id || typeof raw.title !== 'string' || !raw.title || groupIds.has(raw.id)) {
      fail('Answer-key groups need unique ids and titles.');
    }
    groupIds.add(raw.id);
  }
  const questionNumbers = new Set<number>();
  key.questions.forEach((raw, index) => {
    if (!isRecord(raw)) fail('Each answer-key row must be an object.');
    assertAllowedKeys(raw, ['gid', 'qnum', 'answer', 'type'], 'Answer-key question');
    if (typeof raw.gid !== 'string' || !groupIds.has(raw.gid) || raw.qnum !== index + 1 || questionNumbers.has(raw.qnum)) {
      fail(`Answer-key question ${index + 1} has an invalid group or number.`);
    }
    questionNumbers.add(raw.qnum);
    if (!Object.prototype.hasOwnProperty.call(raw, 'answer')) fail(`Answer-key question ${index + 1} has no answer.`);
    const answer = raw.answer;
    const validAnswer = typeof answer === 'string' && answer.length > 0
      || typeof answer === 'number' && Number.isFinite(answer)
      || Array.isArray(answer) && answer.length > 0 && answer.every((part) => typeof part === 'string' || typeof part === 'number');
    if (!validAnswer) fail(`Answer-key question ${index + 1} has an invalid answer.`);
    if ('type' in raw && raw.type !== 'text') fail(`Answer-key question ${index + 1} has an unsupported type.`);
  });
  return key as unknown as TestKey;
}

/** Check that the answer-free payload and its private key describe the same
 *  questions in the same order, including their groups. */
export function validatePrivateTestPair(payload: PrivateTestPayload, key: TestKey): void {
  if (payload.questions.length !== key.questions.length) fail('The question and answer-key files have different question counts.');
  const payloadShape = payload.questions.map((question) => `${question.gid}:${question.qnum}`).join(',');
  const keyShape = key.questions.map((question) => `${question.gid}:${question.qnum}`).join(',');
  if (payloadShape !== keyShape) fail('The question and answer-key files are not aligned question-for-question.');
  const payloadGroups = payload.groups.map((group) => `${group.id}:${group.title}`).join(',');
  const keyGroups = key.groups.map((group) => `${group.id}:${group.title}`).join(',');
  if (payloadGroups !== keyGroups) fail('The question and answer-key files have different groups.');
}
