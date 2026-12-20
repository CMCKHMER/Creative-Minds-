import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, setDoc, Timestamp } from 'firebase/firestore';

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
const unverified = () => env.authenticatedContext('student', { email: 'student@example.test', email_verified: false }).firestore();
const legacyStudent = () => env.authenticatedContext('student', {
  email: 'student@example.test', email_verified: false, legacy_email_verified: true,
}).firestore();
const revokedLegacyStudent = () => env.authenticatedContext('revoked-student', {
  email: 'revoked@example.test', email_verified: false, legacy_email_verified: true,
}).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const enrollment = (db, uid = 'student') => doc(db, 'classes', 'class-a', 'enrollments', uid);
const enrollmentData = { studentName: 'Student', teacherUid: 'teacher', enrolledAt: Timestamp.now() };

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
      setDoc(enrollment(db), enrollmentData),
      setDoc(enrollment(db, 'revoked-student'), { studentName: 'Revoked', teacherUid: 'teacher', enrolledAt: Timestamp.now() }),
      setDoc(doc(db, 'legacy_email_revocations', 'revoked-student'), { uid: 'revoked-student' }),
      // A legacy record with a forged stamp must not grant deletion rights.
      setDoc(enrollment(db, 'legacy'), { studentName: 'Legacy', teacherUid: 'other-teacher', enrolledAt: Timestamp.now() }),
    ]);
  });
});
after(async () => { if (env) await env.cleanup(); });

test('only a verified teacher can create a class attributed to themselves', async () => {
  await assertSucceeds(setDoc(doc(teacher(), 'classes', 'new-class'), { teacherUid: 'teacher', name: 'New class' }));
  await assertFails(setDoc(doc(teacher(), 'classes', 'forged-class'), { teacherUid: 'other-teacher' }));
  await assertFails(setDoc(doc(student(), 'classes', 'student-class'), { teacherUid: 'student' }));
  await assertFails(setDoc(doc(guest(), 'classes', 'guest-class'), { teacherUid: 'guest' }));
});

test('students can read only their own enrollment and cannot list the roster', async () => {
  await assertSucceeds(getDoc(enrollment(student())));
  await assertFails(getDoc(enrollment(otherStudent())));
  await assertFails(getDoc(enrollment(unverified())));
  await assertFails(getDoc(enrollment(guest())));
  await assertFails(getDocs(collection(student(), 'classes', 'class-a', 'enrollments')));
  await assertFails(getDocs(collection(guest(), 'classes', 'class-a', 'enrollments')));
});

test('trusted legacy claims pass student activity access, but revoked and unclaimed accounts do not', async () => {
  await assertSucceeds(getDoc(enrollment(legacyStudent())));
  // A post-cutoff unverified account has no server-minted legacy claim.
  await assertFails(getDoc(enrollment(unverified())));
  await assertFails(getDoc(enrollment(revokedLegacyStudent())));
});

test('only the parent class owner can read the roster', async () => {
  await assertSucceeds(getDoc(enrollment(teacher())));
  await assertSucceeds(getDocs(collection(teacher(), 'classes', 'class-a', 'enrollments')));
  await assertFails(getDoc(enrollment(otherTeacher())));
  await assertFails(getDocs(collection(otherTeacher(), 'classes', 'class-a', 'enrollments')));
});

test('student enrollment writes cannot forge identity, teacher, or arbitrary fields', async () => {
  await assertSucceeds(setDoc(enrollment(student()), enrollmentData));
  await assertSucceeds(setDoc(enrollment(otherStudent(), 'other-student'), { studentName: 'Other', enrolledAt: Timestamp.now() }));
  await assertFails(setDoc(enrollment(otherStudent()), enrollmentData));
  await assertFails(setDoc(enrollment(student()), { ...enrollmentData, teacherUid: 'other-teacher' }));
  await assertFails(setDoc(enrollment(student()), { ...enrollmentData, extra: 'unexpected' }));
  await assertFails(setDoc(enrollment(unverified()), enrollmentData));
  await assertFails(setDoc(doc(student(), 'classes', 'missing', 'enrollments', 'student'), enrollmentData));
});

test('deletion uses parent ownership, not an untrusted enrollment stamp', async () => {
  await assertFails(deleteDoc(enrollment(otherTeacher(), 'legacy')));
  await assertSucceeds(deleteDoc(enrollment(teacher(), 'legacy')));
  await assertSucceeds(deleteDoc(enrollment(otherStudent(), 'other-student')));
});
