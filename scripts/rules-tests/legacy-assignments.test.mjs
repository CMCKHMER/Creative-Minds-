// Legacy-twin test_assignments create contract.
//
// The private-week5 suite covers the payload-delivered path; this suite
// locks the LEGACY path the dashboard panel actually sends for planner
// twins (metadata-only assignment, questions in the static private page):
//   - exact client payload succeeds when the class doc is owned by the
//     signed-in teacher (ownsClassForTeacher is the create-only gate that
//     reads list/read fine but rejects the write with 403 otherwise);
//   - another teacher's class doc, a missing class doc, a questionPayload
//     smuggled onto a legacy testId, and a non-integer durationMinutes all
//     fail closed.
// Payload types mirror src/lib/testDb.ts createAssignment REST encoding
// (string -> stringValue, integer -> integerValue, Date -> timestampValue,
// createdAt stays an ISO string) 1:1 through the Admin SDK types used here.
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator || !/^(127\.0\.0\.1|localhost):\d+$/.test(emulator)) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

let env;
const teacher = () => env.authenticatedContext('legacy-teacher', { email: 'legacy-teacher@aii.edu.kh', email_verified: true }).firestore();

const now = Date.now();
const timestamp = (offset = 0) => Timestamp.fromDate(new Date(now + offset));

function legacyAssignment(overrides = {}) {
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
      // Exactly what firebaseDb.createClass stamps on a class doc:
      setDoc(doc(db, 'classes', 'legacy-class-a'), {
        teacherUid: 'legacy-teacher',
        name: 'Class A',
        program: 'TOEFL',
        gradeLevel: 'B2',
        code: 'CMC-AAAA11',
        isActive: true,
        createdAt: Timestamp.now(),
      }),
      setDoc(doc(db, 'classes', 'legacy-class-b'), {
        teacherUid: 'someone-else',
        name: 'Class B',
        program: 'TOEFL',
        gradeLevel: 'B2',
        code: 'CMC-BBBB22',
        isActive: true,
        createdAt: Timestamp.now(),
      }),
    ]);
  });
});

after(async () => { if (env) await env.cleanup(); });

test('legacy twin create with the exact client payload succeeds for the class owner', async () => {
  await assertSucceeds(setDoc(doc(teacher(), 'test_assignments', 'legacy-ok-1'), legacyAssignment()));
});

test('create fails when the class doc is owned by another teacher', async () => {
  await assertFails(setDoc(doc(teacher(), 'test_assignments', 'legacy-other-class'), legacyAssignment({ classId: 'legacy-class-b' })));
});

test('create fails when the class doc does not exist', async () => {
  await assertFails(setDoc(doc(teacher(), 'test_assignments', 'legacy-missing-class'), legacyAssignment({ classId: 'legacy-class-missing' })));
});

test('create fails when a legacy assignment carries a questionPayload', async () => {
  await assertFails(setDoc(
    doc(teacher(), 'test_assignments', 'legacy-with-payload'),
    legacyAssignment({ questionPayload: { testId: 'biweek-week8-recap-grammar', questions: [] } }),
  ));
});

test('create fails when durationMinutes is not an integer', async () => {
  await assertFails(setDoc(doc(teacher(), 'test_assignments', 'legacy-double-duration'), legacyAssignment({ durationMinutes: 20.5 })));
});
