// Legacy (static-page) test_submissions create contract.
//
// The private-week5 suite covers the payload-delivered path; this suite
// locks the LEGACY path written by the static private pages
// (public/biweek-planner/tests/private/*.html, template
// scripts/make_private_test.mjs). Regression guarded here: the pages used
// to omit `teacherUid` from the submission payload, but
// legacySubmissionCreateDataOk requires it (non-empty, and equal to the
// assignment's teacherUid) — every real student submit was refused with
// 403 ("submission was rejected") and nothing reached the teacher feed.
// Payload types mirror the pages' Firestore REST encoding 1:1.
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator || !(/^(127\.0\.0\.1|localhost):\d+$/.test(emulator))) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

let env;
const student = () => env.authenticatedContext('legacy-student', { email: 'legacy-student@aii.edu.kh', email_verified: true }).firestore();

const now = Date.now();
const timestamp = (offset = 0) => Timestamp.fromDate(new Date(now + offset));

function legacyAssignment() {
  return {
    testId: 'biweek-week8-recap-grammar',
    title: 'Week 8 Recap Grammar',
    classId: 'legacy-class-a',
    className: 'Class A',
    teacherUid: 'legacy-teacher',
    opensAt: timestamp(-60_000),
    closesAt: timestamp(7 * 24 * 3600_000),
    durationMinutes: 20,
    createdAt: new Date(now).toISOString(),
  };
}

function legacySubmission(assignmentId, overrides = {}) {
  return {
    assignmentId,
    testId: 'biweek-week8-recap-grammar',
    classId: 'legacy-class-a',
    studentUid: 'legacy-student',
    studentName: 'Legacy Student',
    teacherUid: 'legacy-teacher',
    status: 'submitted',
    answers: { q1: '0' },
    integrity: { fsExits: 1, blurs: 2 },
    startedAt: timestamp(-60_000),
    submittedAt: timestamp(),
    ...overrides,
  };
}

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  // The npm script runs suites sequentially; clear fixtures left by the previous suite.
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, 'teachers', 'legacy-teacher'), { uid: 'legacy-teacher' }),
      setDoc(doc(db, 'classes', 'legacy-class-a'), {
        teacherUid: 'legacy-teacher',
        name: 'Class A',
        program: 'TOEFL',
        gradeLevel: 'B2',
        code: 'CMC-AAAA11',
        isActive: true,
        createdAt: Timestamp.now(),
      }),
      setDoc(doc(db, 'classes', 'legacy-class-a', 'enrollments', 'legacy-student'), {
        uid: 'legacy-student',
        studentName: 'Legacy Student',
        joinedAt: Timestamp.now(),
      }),
      setDoc(doc(db, 'test_assignments', 'legacy-sub-ok'), legacyAssignment()),
      setDoc(doc(db, 'test_assignments', 'legacy-sub-not-allowed'), legacyAssignment()),
      setDoc(doc(db, 'test_assignments', 'legacy-sub-wrong-teacher'), legacyAssignment()),
    ]);
  });
});

after(async () => { if (env) await env.cleanup(); });

test('legacy submission with the exact page payload (incl. teacherUid) succeeds', async () => {
  const assignmentId = 'legacy-sub-ok';
  await assertSucceeds(setDoc(
    doc(student(), 'test_submissions', `${assignmentId}__legacy-student`),
    legacySubmission(assignmentId),
  ));
});

test('legacy submission without teacherUid is refused (the live 403 regression)', async () => {
  const assignmentId = 'legacy-sub-not-allowed';
  const payload = legacySubmission(assignmentId);
  delete payload.teacherUid;
  await assertFails(setDoc(
    doc(student(), 'test_submissions', `${assignmentId}__legacy-student`),
    payload,
  ));
});

test('legacy submission with a teacherUid that does not match the assignment is refused', async () => {
  const assignmentId = 'legacy-sub-wrong-teacher';
  await assertFails(setDoc(
    doc(student(), 'test_submissions', `${assignmentId}__legacy-student`),
    legacySubmission(assignmentId, { teacherUid: 'someone-else' }),
  ));
});

test('a second submit for the same assignment+student is refused (one attempt)', async () => {
  const assignmentId = 'legacy-sub-ok';
  await assertFails(setDoc(
    doc(student(), 'test_submissions', `${assignmentId}__legacy-student`),
    legacySubmission(assignmentId),
  ));
});
