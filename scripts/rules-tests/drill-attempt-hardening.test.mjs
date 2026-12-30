// Dec 2026 hardening regression tests.
//
// Two rules changed:
//   1. user_avatars.get  — request.auth != null  →  isVerifiedUser() || owner.
//      (Unverified throwaway accounts can no longer fetch a child's photo.)
//   2. drill_attempts creates (both branches) — submittedAt must be a real
//      timestamp and, when the optional first-try fields are present, they
//      must be plain in-range integers.
//
// The "do not break" contract this file locks in:
//   • the rfc3 KID CLASSROOM branch still accepts a typed-name homework
//     submission exactly the way the live pages post it (incl. the optional
//     first-try triple and the homeworkDate extra field);
//   • the public read of drill_attempts is untouched (class leaderboards,
//     teacher score sheets, students' own homework panels);
//   • verified members can still read any single avatar for leaderboards.
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, query, setDoc, Timestamp, where } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}

const OWNER_UID = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';

let env;
const owner = () => env.authenticatedContext(OWNER_UID, { email: 'owner@aii.edu.kh', email_verified: true }).firestore();
const member = () => env.authenticatedContext('member', { email: 'member@example.test', email_verified: true }).firestore();
const unverified = () => env.authenticatedContext('unverified', { email: 'unverified@example.test', email_verified: false }).firestore();
const guest = () => env.unauthenticatedContext().firestore();

const classroomAttempt = (over = {}) => ({
  drillSlug: 'unit13hw.html',
  drillTitle: 'Unit 13 · Homework',
  drillSource: 'rfc3',
  studentName: 'Sok Dara',
  studentUid: '',
  scorePct: 87,
  correctCount: 26,
  totalCount: 30,
  classId: null,
  submittedAt: Timestamp.now(),
  ...over,
});

const accountAttempt = (uid, over = {}) => ({
  drillSlug: 'syntax-clash-pro.html',
  drillTitle: 'Syntax Clash',
  drillSource: 'learning-games',
  studentName: 'Sok Dara',
  studentUid: uid,
  scorePct: 64,
  correctCount: 16,
  totalCount: 25,
  submittedAt: Timestamp.now(),
  ...over,
});

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'user_avatars', 'some-child'), {
      uid: 'some-child',
      kind: 'photo',
      photo: 'data:image/jpeg;base64,AAAA',
      preset: '',
      updatedAt: Timestamp.now(),
    });
  });
});

after(async () => { if (env) await env.cleanup(); });

// ── 1. The classroom flow keeps working (the "do not break" guarantee) ──

test('rfc3 guest homework submission still succeeds exactly as the live pages post it', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'drill_attempts', 'guest-ok-1'), classroomAttempt()));
});

test('rfc3 guest submission with the optional first-try triple still succeeds', async () => {
  await assertSucceeds(setDoc(doc(guest(), 'drill_attempts', 'guest-ok-2'), classroomAttempt({
    firstCorrectCount: 18,
    firstAnsweredCount: 22,
    checkCount: 3,
    homeworkDate: '2026-12-18',
  })));
});

test('verified account submission still succeeds', async () => {
  await assertSucceeds(setDoc(doc(member(), 'drill_attempts', 'member-ok-1'), accountAttempt('member')));
});

test('the public scoreboard read is untouched (class leaderboards, teacher sheets)', async () => {
  await assertSucceeds(getDocs(collection(guest(), 'drill_attempts')));
  await assertSucceeds(getDocs(query(collection(member(), 'drill_attempts'), where('drillSlug', '==', 'unit13hw.html'))));
});

// ── 2. New validation: timestamps and first-try integers ──────────────────

test('guest submission without submittedAt is rejected', async () => {
  const { submittedAt, ...rest } = classroomAttempt();
  await assertFails(setDoc(doc(guest(), 'drill_attempts', 'guest-no-ts'), rest));
});

test('guest submission with a string (not timestamp) submittedAt is rejected', async () => {
  await assertFails(setDoc(doc(guest(), 'drill_attempts', 'guest-str-ts'), classroomAttempt({ submittedAt: '2026-12-18T03:00:00Z' })));
});

test('verified account submission without submittedAt is rejected', async () => {
  const { submittedAt, ...rest } = accountAttempt('member');
  await assertFails(setDoc(doc(member(), 'drill_attempts', 'member-no-ts'), rest));
});

test('forged first-try values are rejected: negative firstCorrectCount', async () => {
  await assertFails(setDoc(doc(guest(), 'drill_attempts', 'guest-bad-1'), classroomAttempt({ firstCorrectCount: -5 })));
});

test('forged first-try values are rejected: absurd firstAnsweredCount', async () => {
  await assertFails(setDoc(doc(guest(), 'drill_attempts', 'guest-bad-2'), classroomAttempt({ firstAnsweredCount: 100000 })));
});

test('forged first-try values are rejected: non-integer checkCount', async () => {
  await assertFails(setDoc(doc(guest(), 'drill_attempts', 'guest-bad-3'), classroomAttempt({ checkCount: 'seven' })));
});

test('forged first-try values are rejected for account submissions too', async () => {
  await assertFails(setDoc(doc(member(), 'drill_attempts', 'member-bad-1'), accountAttempt('member', { firstCorrectCount: 9999 })));
});

// ── 3. Avatars: verified members yes, unverified accounts no ──────────────

test('a verified member can still fetch a single leaderboard avatar', async () => {
  await assertSucceeds(getDoc(doc(member(), 'user_avatars', 'some-child')));
});

test('an unverified signed-in account can no longer fetch a child avatar', async () => {
  await assertFails(getDoc(doc(unverified(), 'user_avatars', 'some-child')));
});

test('a signed-out visitor still cannot fetch a child avatar', async () => {
  await assertFails(getDoc(doc(guest(), 'user_avatars', 'some-child')));
});

test('the site owner can still enumerate avatars for moderation', async () => {
  await assertSucceeds(getDocs(collection(owner(), 'user_avatars')));
});
