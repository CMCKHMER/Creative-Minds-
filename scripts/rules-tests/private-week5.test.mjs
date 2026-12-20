import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator || !/^(127\.0\.0\.1|localhost):\d+$/.test(emulator)) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

let env;
const teacher = () => env.authenticatedContext('teacher', { email: 'teacher@aii.edu.kh', email_verified: true }).firestore();
const otherTeacher = () => env.authenticatedContext('other-teacher', { email: 'other@aii.edu.kh', email_verified: true }).firestore();
const student = () => env.authenticatedContext('student', { email: 'student@example.test', email_verified: true }).firestore();
const otherStudent = () => env.authenticatedContext('other-student', { email: 'other@example.test', email_verified: true }).firestore();
const guest = () => env.unauthenticatedContext().firestore();

const slug = 'week5-phrasal-verbs';
const testId = `biweek-${slug}`;
const now = Date.now();
const timestamp = (offset = 0) => Timestamp.fromDate(new Date(now + offset));

function payloadFixture() {
  return {
    testId,
    meta: { title: 'Private rules drill', kicker: 'Week 5', instructions: 'Choose one answer.' },
    groups: [
      { id: 'g1', title: 'Part 1', dirs: 'Choose the best answer.' },
      { id: 'g2', title: 'Part 2', focus: '', passage: 'A short passage.' },
    ],
    questions: Array.from({ length: 20 }, (_, index) => ({
      gid: index < 10 ? 'g1' : 'g2',
      qnum: index + 1,
      prompt: `Question ${index + 1}`,
      choices: ['zero', 'one', 'two', 'three'],
    })),
  };
}

function keyFixture(assignmentId, payload) {
  return {
    testId: payload.testId,
    title: payload.meta.title,
    source: 'rules-test',
    groups: payload.groups,
    questions: payload.questions.map((question) => ({
      gid: question.gid,
      qnum: question.qnum,
      answer: String((question.qnum - 1) % 4),
    })),
    generatedAt: new Date(now).toISOString(),
    assignmentId,
    teacherUid: 'teacher',
    questionPayload: payload,
  };
}

function assignmentFixture(assignmentId, payload, overrides = {}) {
  return {
    testId: payload.testId,
    title: payload.meta.title,
    classId: 'class-a',
    className: 'Class A',
    teacherUid: 'teacher',
    opensAt: timestamp(-60_000),
    closesAt: timestamp(3_600_000),
    durationMinutes: 20,
    questionPayload: payload,
    questionCount: 20,
    createdAt: new Date(now).toISOString(),
    ...overrides,
  };
}

function submissionFixture(assignmentId, payload, overrides = {}) {
  return {
    assignmentId,
    testId: payload.testId,
    classId: 'class-a',
    teacherUid: 'teacher',
    studentUid: 'student',
    studentName: 'Student',
    status: 'submitted',
    answers: { q1: '0' },
    integrity: { fsExits: 0, blurs: 0 },
    startedAt: timestamp(-30_000),
    submittedAt: timestamp(),
    ...overrides,
  };
}

function scoreFixture(assignmentId, payload) {
  const id = `${assignmentId}__student`;
  return {
    id,
    assignmentId,
    testId: payload.testId,
    studentUid: 'student',
    studentName: 'Student',
    correctCount: 20,
    totalCount: 20,
    scorePct: 100,
    perSkill: payload.groups.map((group) => ({ id: group.id, title: group.title, correct: 10, total: 10 })),
    missed: [],
    gradedAt: new Date(now).toISOString(),
    gradedBy: 'teacher',
    teacherUid: 'teacher',
  };
}

async function writeKeyStages(keyRef, key) {
  // One create plus one update per question; stage 21 is publishable.
  for (let setupStage = 1; setupStage <= 21; setupStage += 1) {
    await assertSucceeds(setDoc(keyRef, { ...key, setupStage }));
  }
}

async function seedAssignment(label, overrides = {}) {
  const assignmentId = `w5-${label}`;
  const payload = payloadFixture();
  const key = keyFixture(assignmentId, payload);
  const assignment = assignmentFixture(assignmentId, payload, overrides);
  await writeKeyStages(doc(teacher(), 'private_test_keys', assignmentId), key);
  await assertSucceeds(setDoc(doc(teacher(), 'test_assignments', assignmentId), assignment));
  return { assignmentId, payload, key, assignment };
}

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  // The npm script runs suites sequentially; clear fixtures left by the previous suite.
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, 'teachers', 'teacher'), { uid: 'teacher' }),
      setDoc(doc(db, 'teachers', 'other-teacher'), { uid: 'other-teacher' }),
      setDoc(doc(db, 'classes', 'class-a'), { teacherUid: 'teacher', name: 'Class A' }),
      setDoc(doc(db, 'classes', 'class-a', 'enrollments', 'student'), {
        studentName: 'Student', teacherUid: 'teacher', enrolledAt: Timestamp.now(),
      }),
    ]);
  });
});

after(async () => { if (env) await env.cleanup(); });

test('private setup requires an exact payload/key pair and protects assignment reads', async () => {
  const { assignmentId, payload } = await seedAssignment('reads');
  await assertSucceeds(getDoc(doc(teacher(), 'test_assignments', assignmentId)));
  await assertSucceeds(getDoc(doc(student(), 'test_assignments', assignmentId)));
  await assertFails(getDoc(doc(otherStudent(), 'test_assignments', assignmentId)));
  await assertFails(getDoc(doc(otherTeacher(), 'test_assignments', assignmentId)));
  await assertFails(getDoc(doc(guest(), 'test_assignments', assignmentId)));

  const missingId = 'w5-missing-key';
  await assertFails(setDoc(doc(teacher(), 'test_assignments', missingId), assignmentFixture(missingId, payload)));

  const mismatchId = 'w5-mismatch';
  const mismatchPayload = payloadFixture();
  mismatchPayload.questions[0].prompt = 'A different prompt';
  await writeKeyStages(doc(teacher(), 'private_test_keys', mismatchId), keyFixture(mismatchId, mismatchPayload));
  await assertFails(setDoc(doc(teacher(), 'test_assignments', mismatchId), assignmentFixture(mismatchId, payload)));

  await assertFails(deleteDoc(doc(teacher(), 'private_test_keys', assignmentId)));
});

test('invalid question references fail during staged validation and optional field types are denied', async () => {
  const id = 'w5-invalid-payload';
  const payload = payloadFixture();
  payload.questions[0].gid = 'not-a-group';
  const key = keyFixture(id, payload);
  const keyRef = doc(teacher(), 'private_test_keys', id);
  // Creation checks the storage/metadata shape. The first dynamic update must
  // reject the invalid question rather than allowing it to reach publication.
  await assertSucceeds(setDoc(keyRef, { ...key, setupStage: 1 }));
  await assertFails(setDoc(keyRef, { ...key, setupStage: 2 }));

  const optionalId = 'w5-invalid-optional';
  const optionalPayload = payloadFixture();
  optionalPayload.meta.icon = null;
  await assertFails(setDoc(doc(teacher(), 'private_test_keys', optionalId), {
    ...keyFixture(optionalId, optionalPayload), setupStage: 1,
  }));
});

test('an incomplete key setup cannot be published', async () => {
  const id = 'w5-incomplete-setup';
  const payload = payloadFixture();
  const key = keyFixture(id, payload);
  const keyRef = doc(teacher(), 'private_test_keys', id);
  await assertSucceeds(setDoc(keyRef, { ...key, setupStage: 1 }));
  await assertFails(setDoc(doc(teacher(), 'test_assignments', id), assignmentFixture(id, payload)));
  await assertSucceeds(deleteDoc(keyRef));
});

test('only an enrolled student can submit inside the assignment window', async () => {
  const { assignmentId, payload } = await seedAssignment('submission');
  const submission = submissionFixture(assignmentId, payload);
  const submissionRef = doc(student(), 'test_submissions', `${assignmentId}__student`);
  await assertSucceeds(setDoc(submissionRef, submission));
  await assertFails(setDoc(doc(student(), 'test_submissions', `${assignmentId}__student`), submission));
  await assertFails(setDoc(doc(otherStudent(), 'test_submissions', `${assignmentId}__other-student`), {
    ...submission, studentUid: 'other-student',
  }));

  const forged = await seedAssignment('forged');
  await assertFails(setDoc(doc(student(), 'test_submissions', `${forged.assignmentId}__student`), {
    ...submissionFixture(forged.assignmentId, forged.payload), teacherUid: 'other-teacher',
  }));

  const closed = await seedAssignment('closed', { opensAt: timestamp(-7_200_000), closesAt: timestamp(-3_600_000) });
  await assertFails(setDoc(doc(student(), 'test_submissions', `${closed.assignmentId}__student`),
    submissionFixture(closed.assignmentId, closed.payload)));
});

test('private scores require the owning teacher and matching submission', async () => {
  const { assignmentId, payload } = await seedAssignment('score');
  const submission = submissionFixture(assignmentId, payload);
  await assertSucceeds(setDoc(doc(student(), 'test_submissions', `${assignmentId}__student`), submission));
  const score = scoreFixture(assignmentId, payload);
  const scoreRef = doc(teacher(), 'test_scores', score.id);
  await assertSucceeds(setDoc(scoreRef, score));
  await assertFails(setDoc(scoreRef, { ...score, unexpected: 'not-allowed' }));
  await assertSucceeds(getDoc(scoreRef));
  await assertFails(getDoc(doc(student(), 'test_scores', score.id)));
  await assertFails(getDoc(doc(otherTeacher(), 'test_scores', score.id)));
  await assertFails(setDoc(doc(otherTeacher(), 'test_scores', `${assignmentId}__other`), {
    ...score, id: `${assignmentId}__other`, studentUid: 'other', teacherUid: 'other-teacher', gradedBy: 'other-teacher',
  }));
  await assertFails(setDoc(scoreRef, { ...score, testId: 'biweek-legacy' }));

  // Simulate legacy/corrupt data that the write rules would reject. A read
  // must still require its assignment and submission, not just a stamped owner.
  const orphan = await seedAssignment('score-orphan-read');
  const orphanScore = scoreFixture(orphan.assignmentId, orphan.payload);
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'test_scores', orphanScore.id), orphanScore);
  });
  await assertFails(getDoc(doc(teacher(), 'test_scores', orphanScore.id)));
});

test('orphan keys can be cleaned up but live keys cannot', async () => {
  const id = 'w5-orphan-cleanup';
  const payload = payloadFixture();
  const key = keyFixture(id, payload);
  const keyRef = doc(teacher(), 'private_test_keys', id);
  await writeKeyStages(keyRef, key);
  await assertSucceeds(deleteDoc(keyRef));

  const live = await seedAssignment('live-delete');
  await assertFails(deleteDoc(doc(teacher(), 'private_test_keys', live.assignmentId)));
});
