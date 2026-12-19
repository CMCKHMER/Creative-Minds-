import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, Timestamp } from 'firebase/firestore';

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!host) throw new Error('FIRESTORE_EMULATOR_HOST is required');
const base = readFileSync('firestore.rules', 'utf8');
const now = Date.now();
const timestamp = (offset = 0) => Timestamp.fromDate(new Date(now + offset));
const slug = 'week5-phrasal-verbs';
const testId = `biweek-${slug}`;

function payloadFixture() {
  return {
    testId,
    meta: { title: 'Private rules drill', kicker: 'Week 5', instructions: 'Choose one answer.' },
    groups: [
      { id: 'g1', title: 'Part 1', dirs: 'Choose the best answer.' },
      { id: 'g2', title: 'Part 2', focus: '', passage: 'A short passage.' },
    ],
    questions: Array.from({ length: 20 }, (_, index) => ({
      gid: index < 10 ? 'g1' : 'g2', qnum: index + 1,
      prompt: `Question ${index + 1}`, choices: ['zero', 'one', 'two', 'three'],
    })),
  };
}
function keyFixture(assignmentId, payload) {
  return {
    testId: payload.testId, title: payload.meta.title, source: 'rules-test',
    groups: payload.groups,
    questions: payload.questions.map((question) => ({ gid: question.gid, qnum: question.qnum, answer: String((question.qnum - 1) % 4) })),
    generatedAt: new Date(now).toISOString(), assignmentId, teacherUid: 'teacher', questionPayload: payload,
  };
}
function withoutOtherUpdates(rules) {
  const start = rules.indexOf('      allow update: if resource.data.setupStage == 1');
  const end = rules.indexOf('      // Cleanup is valid only while the assignment does not exist.', start);
  if (start < 0 || end < 0) throw new Error('update block not found');
  const firstEnd = rules.indexOf('      allow update: if resource.data.setupStage == 2', start);
  return rules.slice(0, firstEnd) + rules.slice(end);
}
function withDiffImmutability(rules) {
  return rules.replace(/        && d\.testId == oldD\.testId[\s\S]*?        && d\.setupStage == oldD\.setupStage \+ 1;/, `        && d.diff(oldD).affectedKeys().hasOnly(['setupStage'])\n        && d.setupStage == oldD.setupStage + 1;`);
}
function withoutStorageGroupEquality(rules) {
  return rules.replace("        && d.groups == d.questionPayload.groups\n", '');
}
function compactQuestions(rules) {
  return rules.replace(/    function privateQuestionAtOk\(p, index\) \{[\s\S]*?\n    \}/, `    function privateQuestionAtOk(p, index) {\n      let q = p.questions[index];\n      return q is map;\n    }`);
}
function withQuestionChunkSize(rules, size) {
  const calls = Array.from({ length: size - 1 }, (_, i) => `        && privateQuestionAtOk(p, start + ${i + 1})`).join('\n');
  return rules.replace(/    function privateQuestionChunkOk\(p, start\) \{[\s\S]*?\n    \}/, `    function privateQuestionChunkOk(p, start) {\n      return privateQuestionAtOk(p, start)\n${calls}\n    }`);
}
const variants = [
  ['current', base],
  ['question-chunk-1', withQuestionChunkSize(base, 1)],
  ['question-chunk-2', withQuestionChunkSize(base, 2)],
  ['question-chunk-3', withQuestionChunkSize(base, 3)],
  ['question-chunk-4', withQuestionChunkSize(base, 4)],
  ['question-chunk-5', withQuestionChunkSize(base, 5)],
  ['compact-question-diagnostic', compactQuestions(base)],
];

async function runVariant(name, rules, index) {
  const projectId = `demo-private-bench-${index}`;
  const env = await initializeTestEnvironment({ projectId, firestore: { rules } });
  const teacher = () => env.authenticatedContext('teacher', { email: 'teacher@aii.edu.kh', email_verified: true }).firestore();
  const results = [];
  const operation = async (label, promise) => {
    try { await promise; results.push(`${label}=OK`); }
    catch (error) { results.push(`${label}=${String(error.message || error).replace(/\s+/g, ' ').slice(0, 180)}`); }
  };
  try {
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await Promise.all([
        setDoc(doc(db, 'teachers', 'teacher'), { uid: 'teacher' }),
        setDoc(doc(db, 'classes', 'class-a'), { teacherUid: 'teacher', name: 'Class A' }),
        setDoc(doc(db, 'classes', 'class-a', 'enrollments', 'student'), { studentName: 'Student', teacherUid: 'teacher', enrolledAt: Timestamp.now() }),
      ]);
    });
    const payload = payloadFixture();
    const id = `w5-${index}`;
    const key = keyFixture(id, payload);
    const ref = doc(teacher(), 'private_test_keys', id);
    await operation('create1', setDoc(ref, { ...key, setupStage: 1 }));
    await operation('update2', setDoc(ref, { ...key, setupStage: 2 }));
    const badPayload = payloadFixture();
    badPayload.questions[0].gid = 'not-a-group';
    const bad = keyFixture(`w5-bad-${index}`, badPayload);
    await operation('bad-create1', setDoc(doc(teacher(), 'private_test_keys', `w5-bad-${index}`), { ...bad, setupStage: 1 }));
    await operation('bad-update2', setDoc(doc(teacher(), 'private_test_keys', `w5-bad-${index}`), { ...bad, setupStage: 2 }));
    const nullPayload = payloadFixture();
    nullPayload.meta.icon = null;
    const nil = keyFixture(`w5-null-${index}`, nullPayload);
    await operation('null-create1', setDoc(doc(teacher(), 'private_test_keys', `w5-null-${index}`), { ...nil, setupStage: 1 }));
  } catch (error) {
    results.push(`SETUP=${String(error.message || error).replace(/\s+/g, ' ').slice(0, 180)}`);
  } finally {
    try { await env.cleanup(); } catch { /* best effort */ }
  }
  console.log(`BENCH ${JSON.stringify({ name, results })}`);
}

for (let i = 0; i < variants.length; i += 1) {
  const [name, rules] = variants[i];
  try { await runVariant(name, rules, i); }
  catch (error) { console.log(`BENCH ${JSON.stringify({ name, setupError: String(error.message || error).slice(0, 300) })}`); }
}
process.exitCode = 1;
