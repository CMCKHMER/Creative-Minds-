import { describe, expect, it } from 'vitest';
import { gradeSubmission } from '../lib/biweeklyGrading';
import type { TestKey } from '../lib/biweeklyGrading';
import {
  containsAnswerFields,
  privateAssignmentPath,
  validatePrivateTestKey,
  validatePrivateTestPair,
  validatePrivateTestPayload,
  validatePrivateTestPayloadPair,
  validateStoredPrivateTestKey,
  PRIVATE_ASSIGNMENT_SETUP_STAGE,
  type PrivateTestPayload,
} from '../lib/privateTestDelivery';

const slug = 'week5-phrasal-verbs';

function payloadFixture(): PrivateTestPayload {
  return {
    testId: `biweek-${slug}`,
    meta: { title: 'Synthetic private drill', kicker: 'Week 5 · test fixture' },
    groups: [
      { id: 'g1', title: 'Part 1' },
      { id: 'g2', title: 'Part 2' },
    ],
    questions: Array.from({ length: 20 }, (_, index) => ({
      gid: index < 10 ? 'g1' : 'g2',
      qnum: index + 1,
      prompt: `Synthetic question ${index + 1}`,
      choices: ['A', 'B', 'C', 'D'],
    })),
  };
}

function keyFixture(payload: PrivateTestPayload): TestKey {
  return {
    testId: payload.testId,
    title: payload.meta.title,
    groups: payload.groups.map((group) => ({ id: group.id, title: group.title })),
    questions: payload.questions.map((question) => ({
      gid: question.gid,
      qnum: question.qnum,
      answer: String((question.qnum - 1) % 4),
    })),
  };
}

describe('private assignment payload and key validation', () => {
  it('accepts an aligned answer-free payload and grades synthetic perfect/one-wrong attempts', () => {
    const payload = validatePrivateTestPayload(payloadFixture(), slug);
    const key = validatePrivateTestKey(keyFixture(payload), slug, 20);
    validatePrivateTestPair(payload, key);
    expect(containsAnswerFields(payload)).toBe(false);
    const answers = Object.fromEntries(key.questions.map((question) => [`q${question.qnum}`, question.answer]));
    expect(gradeSubmission(key, answers)).toMatchObject({ correctCount: 20, scorePct: 100, missed: [] });
    answers.q1 = answers.q1 === '0' ? '1' : '0';
    expect(gradeSubmission(key, answers)).toMatchObject({ correctCount: 19, scorePct: 95, missed: [1] });
  });

  it('rejects answers hidden in nested question or metadata fields', () => {
    const withQuestionAnswer = payloadFixture() as unknown as Record<string, unknown>;
    (withQuestionAnswer.questions as Record<string, unknown>[])[0].answer = '0';
    expect(() => validatePrivateTestPayload(withQuestionAnswer, slug)).toThrow(/answer/i);
    const withMetadataKey = payloadFixture() as unknown as Record<string, unknown>;
    (withMetadataKey.meta as Record<string, unknown>).answerKey = 'secret';
    expect(() => validatePrivateTestPayload(withMetadataKey, slug)).toThrow(/answer/i);
    expect(containsAnswerFields({ outer: { correctChoice: 'A' } })).toBe(true);
  });

  it('rejects unknown schema fields, wrong counts, and misaligned keys', () => {
    const unknown = payloadFixture() as unknown as Record<string, unknown>;
    unknown.extra = 'not allowed';
    expect(() => validatePrivateTestPayload(unknown, slug)).toThrow(/unsupported/i);
    const short = payloadFixture();
    short.questions.pop();
    expect(() => validatePrivateTestPayload(short, slug)).toThrow(/exactly 20/);
    const payload = payloadFixture();
    const key = keyFixture(payload);
    key.questions[1].gid = 'g2';
    expect(() => validatePrivateTestPair(payload, key)).toThrow(/aligned/i);
    key.questions[1].gid = 'g1';
    key.groups[1].title = 'Different group';
    expect(() => validatePrivateTestPair(payload, key)).toThrow(/groups/i);
  });

  it('validates stored ownership and exact payload snapshots separately from uploaded keys', () => {
    const payload = validatePrivateTestPayload(payloadFixture(), slug);
    const key = keyFixture(payload);
    const stored = {
      ...key,
      groups: payload.groups,
      assignmentId: 'assignment_123',
      teacherUid: 'teacher-1',
      questionPayload: payload,
      setupStage: PRIVATE_ASSIGNMENT_SETUP_STAGE,
    };
    const validated = validateStoredPrivateTestKey(stored, slug, 'assignment_123', 'teacher-1');
    expect(validated.questionPayload).toEqual(payload);
    expect(validated.setupStage).toBe(PRIVATE_ASSIGNMENT_SETUP_STAGE);
    expect(() => validateStoredPrivateTestKey({ ...stored, setupStage: 1 }, slug, 'assignment_123', 'teacher-1')).toThrow(/setup stage/);
    expect(() => validatePrivateTestKey({ ...key, setupStage: PRIVATE_ASSIGNMENT_SETUP_STAGE }, slug, 20)).toThrow(/unsupported/);
    expect(() => validateStoredPrivateTestKey(stored, slug, 'other-assignment', 'teacher-1')).toThrow(/different assignment/);
    expect(() => validateStoredPrivateTestKey(stored, slug, 'assignment_123', 'other-teacher')).toThrow(/different teacher/);
    expect(() => validatePrivateTestPayloadPair(payload, { ...payload, meta: { ...payload.meta, title: 'Changed' } })).toThrow(/different question payloads/);
    expect(() => validatePrivateTestPair(payload, { ...key, testId: 'biweek-other' })).toThrow(/testId/);
  });

  it('rejects null optional fields and unknown group references in both validators', () => {
    const payload = payloadFixture() as unknown as Record<string, unknown>;
    (payload.meta as Record<string, unknown>).icon = null;
    expect(() => validatePrivateTestPayload(payload, slug)).toThrow(/string/);
    const valid = payloadFixture();
    valid.questions[0].gid = 'missing-group';
    expect(() => validatePrivateTestPayload(valid, slug)).toThrow(/group reference/);
  });

  it('only creates private links for private slugs and safe assignment ids', () => {
    expect(privateAssignmentPath(slug, 'assignment_123')).toBe(`biweek-planner/tests/private/${slug}.html?assignment=assignment_123`);
    // Legacy twins are private pages too (metadata-only assignments).
    expect(privateAssignmentPath('week3-listening', 'assignment_123')).toBe('biweek-planner/tests/private/week3-listening.html?assignment=assignment_123');
    expect(() => privateAssignmentPath('rhetorical', 'assignment_123')).toThrow(/private-assignment/);
    expect(() => privateAssignmentPath(slug, '../secret')).toThrow(/Invalid assignment/);
  });
});
