import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const projectId = 'demo-cmc-enrollment-rules';
if (!/^(127\.0\.0\.1|localhost):\d+$/.test(process.env.FIRESTORE_EMULATOR_HOST || '')) {
  throw new Error('Run with npm run test:rules against the local Firestore emulator only.');
}
let env;
const context = (uid, emailVerified = true) => env.authenticatedContext(uid, {
  email: `${uid}@aii.edu.kh`, email_verified: emailVerified,
}).firestore();

before(async () => {
  env = await initializeTestEnvironment({ projectId, firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
  // The npm script runs suites sequentially; clear fixtures left by the previous suite.
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([
      setDoc(doc(db, 'site_config', 'teacher_access'), { revokedUids: ['revoked-rules-test'], approvedUids: [] }),
      setDoc(doc(db, 'assessment_classes', 'revoked-rules-test-class'), { teacherUid: 'revoked-rules-test' }),
      setDoc(doc(db, 'assessment_classes', 'active-rules-test-class'), { teacherUid: 'active-rules-test' }),
      setDoc(doc(db, 'assessment_classes', 'revoked-rules-test-class', 'students', 'pupil'), { name: 'Pupil' }),
    ]);
  });
});
after(async () => { if (env) await env.cleanup(); });

test('revoked school-domain teachers cannot read or write their assessment workspace', async () => {
  const db = context('revoked-rules-test');
  await assertFails(getDoc(doc(db, 'assessment_classes', 'revoked-rules-test-class')));
  await assertFails(getDoc(doc(db, 'assessment_classes', 'revoked-rules-test-class', 'students', 'pupil')));
  await assertFails(setDoc(doc(db, 'assessment_classes', 'revoked-rules-test-new'), { teacherUid: 'revoked-rules-test' }));
});

test('an active verified school-domain teacher retains their own workspace', async () => {
  await assertSucceeds(getDoc(doc(context('active-rules-test'), 'assessment_classes', 'active-rules-test-class')));
  await assertFails(getDoc(doc(context('active-rules-test', false), 'assessment_classes', 'active-rules-test-class')));
  await assertFails(getDoc(doc(context('active-rules-test'), 'assessment_classes', 'revoked-rules-test-class')));
});
