// Consolidated-hub privacy contract: student results are private to the
// owning teacher plus the CMC admin (site owner).
//
//   - invite_attempts, test_assignments, test_submissions, test_scores:
//     the CMC admin (isCmcAdmin) may read/list across teachers for
//     oversight; the owning teacher keeps read access exactly as before
//     (filtered lists still work, unfiltered lists still fail for
//     non-admin teachers); other teachers and students stay locked out.
//   - test_keys / private_test_keys (answer material): TEACHER-ONLY —
//     the admin branch deliberately does NOT extend to keys.
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, Timestamp, where } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
const emulator = process.env.FIRESTORE_EMULATOR_HOST;
if (!emulator || !(/^(127\.0\.0\.1|localhost):\d+$/.test(emulator))) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

// Must match isSiteOwnerAccount() in firestore.rules.
const ADMIN_UID = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';

let env;
const as = (uid, email) => env.authenticatedContext(uid, { email, email_verified: true }).firestore();
const admin = () => as(ADMIN_UID, 'owner@aii.edu.kh');
const teacherA = () => as('teacher-a', 'teacher-a@aii.edu.kh');
const teacherB = () => as('teacher-b', 'teacher-b@aii.edu.kh');
const student = () => as('student-a', 'student-a@aii.edu.kh');

const now = Date.now();
const ts = (offset = 0) => Timestamp.fromDate(new Date(now + offset));

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  // The npm script runs suites sequentially; clear fixtures left by the previous suite.
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, 'teachers', 'teacher-a'), { uid: 'teacher-a' }),
      setDoc(doc(db, 'teachers', 'teacher-b'), { uid: 'teacher-b' }),
      setDoc(doc(db, 'teachers', ADMIN_UID), { uid: ADMIN_UID }),
      setDoc(doc(db, 'invite_codes', 'TEACHER-TEST'), { teacherUid: 'teacher-a', code: 'TEACHER-TEST' }),
      setDoc(doc(db, 'invite_attempts', 'inv-a'), {
        teacherUid: 'teacher-a', inviteCode: 'TEACHER-TEST',
        studentName: 'A Student', studentCode: 'S1', drillSlug: '9b-w2-grammar',
        drillTitle: 'Grammar', scorePct: 0, correctCount: 0, totalCount: 20,
        sealed: true, sheet: '{"v":1,"a":{}}', submittedAt: new Date(now).toISOString(),
      }),
      setDoc(doc(db, 'test_assignments', 'asn-a'), {
        testId: 'biweek-9b-w2-grammar', title: 'Grammar', classId: 'class-a',
        className: 'Class A', teacherUid: 'teacher-a',
        opensAt: ts(-60_000), closesAt: ts(7 * 24 * 3600_000),
        durationMinutes: 20, createdAt: new Date(now).toISOString(),
      }),
      setDoc(doc(db, 'test_submissions', 'asn-a__student-a'), {
        assignmentId: 'asn-a', testId: 'biweek-9b-w2-grammar', classId: 'class-a',
        teacherUid: 'teacher-a', studentUid: 'student-a', studentName: 'A Student',
        status: 'submitted', answers: { q1: '0' }, integrity: { fsExits: 0, blurs: 0 },
        startedAt: ts(-60_000), submittedAt: ts(),
      }),
      setDoc(doc(db, 'test_scores', 'asn-a__student-a'), {
        assignmentId: 'asn-a', testId: 'biweek-9b-w2-grammar',
        teacherUid: 'teacher-a', studentUid: 'student-a', studentName: 'A Student',
        correctCount: 18, totalCount: 20, scorePct: 90, perSkill: [], missed: [],
        gradedAt: new Date(now).toISOString(), gradedBy: 'teacher-a',
      }),
      setDoc(doc(db, 'test_keys', 'biweek-9b-w2-grammar'), {
        testId: 'biweek-9b-w2-grammar', title: 'Grammar', teacherUid: 'teacher-a',
        groups: [], questions: [],
      }),
      setDoc(doc(db, 'private_test_keys', 'asn-a'), {
        assignmentId: 'asn-a', testId: 'biweek-week5-grammar', teacherUid: 'teacher-a',
      }),
    ]);
  });
});

after(async () => { if (env) await env.cleanup(); });

test('admin can read and list invite attempts across teachers', async () => {
  await assertSucceeds(getDoc(doc(admin(), 'invite_attempts', 'inv-a')));
  const all = await getDocs(collection(admin(), 'invite_attempts'));
  if (all.size !== 1) throw new Error(`expected 1 invite attempt, got ${all.size}`);
});

test('owning teacher keeps invite access; filtered list still works', async () => {
  await assertSucceeds(getDoc(doc(teacherA(), 'invite_attempts', 'inv-a')));
  await assertSucceeds(getDocs(query(
    collection(teacherA(), 'invite_attempts'),
    where('teacherUid', '==', 'teacher-a'),
  )));
});

test('another teacher cannot read or enumerate invite attempts', async () => {
  await assertFails(getDoc(doc(teacherB(), 'invite_attempts', 'inv-a')));
  await assertFails(getDocs(collection(teacherB(), 'invite_attempts')));
});

test('admin can read/list assignments, submissions and scores', async () => {
  await assertSucceeds(getDoc(doc(admin(), 'test_assignments', 'asn-a')));
  await assertSucceeds(getDocs(collection(admin(), 'test_assignments')));
  await assertSucceeds(getDoc(doc(admin(), 'test_submissions', 'asn-a__student-a')));
  await assertSucceeds(getDocs(query(
    collection(admin(), 'test_submissions'),
    where('assignmentId', '==', 'asn-a'),
    where('teacherUid', '==', 'teacher-a'),
  )));
  await assertSucceeds(getDoc(doc(admin(), 'test_scores', 'asn-a__student-a')));
  await assertSucceeds(getDocs(collection(admin(), 'test_scores')));
});

test('another teacher cannot read assignments, submissions or scores', async () => {
  await assertFails(getDoc(doc(teacherB(), 'test_assignments', 'asn-a')));
  await assertFails(getDoc(doc(teacherB(), 'test_submissions', 'asn-a__student-a')));
  await assertFails(getDoc(doc(teacherB(), 'test_scores', 'asn-a__student-a')));
  await assertFails(getDocs(collection(teacherB(), 'test_submissions')));
});

test('answer keys stay teacher-only, even for the admin', async () => {
  await assertFails(getDoc(doc(admin(), 'test_keys', 'biweek-9b-w2-grammar')));
  await assertFails(getDoc(doc(admin(), 'private_test_keys', 'asn-a')));
  await assertSucceeds(getDoc(doc(teacherA(), 'test_keys', 'biweek-9b-w2-grammar')));
});

test('students keep own-submission access but not scores or invites', async () => {
  await assertSucceeds(getDoc(doc(student(), 'test_submissions', 'asn-a__student-a')));
  await assertFails(getDoc(doc(student(), 'test_scores', 'asn-a__student-a')));
  await assertFails(getDoc(doc(student(), 'invite_attempts', 'inv-a')));
});
