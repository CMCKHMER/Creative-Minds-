import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

let env;
const teacher = () => env.authenticatedContext('teacher', { email: 'teacher@aii.edu.kh', email_verified: true }).firestore();
const student = () => env.authenticatedContext('student', { email: 'student@example.test', email_verified: true }).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const ids = [
  'hw-kid6-u9-hw1',
  'hw-kid12-u9-hw1', 'hw-kid12-u9-hw2', 'hw-kid12-u9-hw3',
  'hw-kid12-u10-hw1', 'hw-kid12-u10-hw2', 'hw-kid12-u11-hw1',
];
const share = (id, shared = true) => ({
  shared,
  homeworkId: id,
  title: 'Classroom homework',
  updatedAt: Timestamp.now(),
});

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'teachers', 'teacher'), { uid: 'teacher' });
  });
});

after(async () => { if (env) await env.cleanup(); });

test('verified teachers can create and close every classroom grade share document', async () => {
  for (const id of ids) {
    await assertSucceeds(setDoc(doc(teacher(), 'biweekly_tests', id), share(id)));
    await assertSucceeds(setDoc(doc(teacher(), 'biweekly_tests', id), share(id, false)));
  }
});

test('students and guests cannot create classroom share documents', async () => {
  for (const id of ids) {
    await assertFails(setDoc(doc(student(), 'biweekly_tests', id), share(id)));
    await assertFails(setDoc(doc(guest(), 'biweekly_tests', id), share(id)));
  }
});

test('the existing rfc3 guest submission branch accepts the homework date', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'drill_attempts', 'unit9-dated-attempt'), {
    drillSlug: 'unit9-related-homework.html',
    drillTitle: 'Unit 9 Related Homework',
    drillSource: 'rfc3',
    studentName: 'Sok Dara',
    studentUid: '',
    homeworkDate: '2026-12-18',
    scorePct: 100,
    correctCount: 15,
    totalCount: 15,
    classId: null,
    submittedAt: Timestamp.now(),
  }));
});
