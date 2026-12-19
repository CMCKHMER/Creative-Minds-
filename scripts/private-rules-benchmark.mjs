import { readFileSync } from 'node:fs';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { doc, setDoc, setLogLevel, Timestamp } from 'firebase/firestore';

setLogLevel('silent');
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
    testId: payload.testId, title: payload.meta.title, source: 'rules-test', groups: payload.groups,
    questions: payload.questions.map((question) => ({ gid: question.gid, qnum: question.qnum, answer: String((question.qnum - 1) % 4) })),
    generatedAt: new Date(now).toISOString(), assignmentId, teacherUid: 'teacher', questionPayload: payload,
  };
}
function assignmentFixture(assignmentId, payload) {
  return {
    testId: payload.testId, title: payload.meta.title, classId: 'class-a', className: 'Class A', teacherUid: 'teacher',
    opensAt: timestamp(-60000), closesAt: timestamp(3600000), durationMinutes: 20,
    questionPayload: payload, questionCount: 20, createdAt: new Date(now).toISOString(),
  };
}
function replaceFunction(rules, name, body) {
  const pattern = new RegExp(`    function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n    \\}`);
  if (!pattern.test(rules)) throw new Error(`function not found: ${name}`);
  return rules.replace(pattern, body);
}
function withQuestionChunkSize(rules, size) {
  const calls = Array.from({ length: size - 1 }, (_, i) => `        && privateQuestionAtOk(p, start + ${i + 1})`).join('\n');
  return replaceFunction(rules, 'privateQuestionChunkOk', `    function privateQuestionChunkOk(p, start) {\n      return privateQuestionAtOk(p, start)\n${calls}\n    }`);
}
function withKeyChunkSize(rules, size) {
  const calls = Array.from({ length: size - 1 }, (_, i) => `        && privateKeyPairAtOk(p, k, start + ${i + 1})`).join('\n');
  return replaceFunction(rules, 'privateKeyChunkAligned', `    function privateKeyChunkAligned(p, k, start) {\n      return privateKeyPairAtOk(p, k, start)\n${calls}\n    }`);
}
function withDiffImmutability(rules) {
  return rules.replace(/        && d\.testId == oldD\.testId[\s\S]*?        && d\.setupStage == oldD\.setupStage \+ 1;/, `        && d.diff(oldD).affectedKeys().hasOnly(['setupStage'])\n        && d.setupStage == oldD.setupStage + 1;`);
}
function withSlimUpdateCommon(rules) {
  return replaceFunction(rules, 'privateTestKeyUpdateCommonOk', `    function privateTestKeyUpdateCommonOk(assignmentId, oldD, d) {\n      return d is map\n        && oldD.teacherUid == request.auth.uid\n        && d.diff(oldD).affectedKeys().hasOnly(['setupStage'])\n        && oldD.setupStage is int\n        && d.setupStage == oldD.setupStage + 1;\n    }`);
}
function compactQuestions(rules) {
  return replaceFunction(rules, 'privateQuestionAtOk', `    function privateQuestionAtOk(p, index) {\n      let q = p.questions[index];\n      return q is map;\n    }`);
}
function singleQuestionRules(source, index) {
  let rules = withQuestionChunkSize(source, 1);
  const first = rules.indexOf('      allow update: if resource.data.setupStage == 1');
  const second = rules.indexOf('      allow update: if resource.data.setupStage == 2', first);
  const cleanup = rules.indexOf('      // Cleanup is valid only while the assignment does not exist.', first);
  if (first < 0 || second < 0 || cleanup < 0) throw new Error('single update block not found');
  rules = rules.slice(0, second) + rules.slice(cleanup);
  return rules.replace('privateQuestionChunkOk(request.resource.data.questionPayload, 0)', `privateQuestionAtOk(request.resource.data.questionPayload, ${index})`);
}
function protocolRules(source, size, createValidates) {
  const starts = Array.from({ length: Math.ceil(20 / size) }, (_, i) => Math.min(i * size, 20 - size));
  let rules = withKeyChunkSize(withQuestionChunkSize(source, size), size);
  const operations = [];
  if (createValidates) {
    // Creation validates the first question chunk; each following update
    // validates its key chunk, then the next question chunk.
    for (let i = 0; i < starts.length; i += 1) {
      if (i > 0) operations.push(['question', starts[i]]);
      operations.push(['key', starts[i]]);
    }
  } else {
    for (const start of starts) operations.push(['question', start], ['key', start]);
  }
  const finalStage = operations.length + 1;
  rules = rules.replace('key.data.setupStage == 9', `key.data.setupStage == ${finalStage}`);
  const createExtra = createValidates ? '\n        && privateQuestionChunkOk(request.resource.data.questionPayload, 0)' : '';
  let updates = '';
  let oldStage = 1;
  for (const [kind, start] of operations) {
    const validator = kind === 'question'
      ? `privateQuestionChunkOk(request.resource.data.questionPayload, ${start})`
      : `privateKeyChunkAligned(request.resource.data.questionPayload.questions, request.resource.data.questions, ${start})`;
    updates += `      allow update: if resource.data.setupStage == ${oldStage}\n`
      + `        && request.resource.data.setupStage == ${oldStage + 1}\n`
      + `        && isVerifiedTeacher()\n`
      + `        && exists(/databases/$(database)/documents/private_test_keys/$(assignmentId))\n`
      + `        && resource.data.teacherUid == request.auth.uid\n`
      + `        && request.resource.data.teacherUid == request.auth.uid\n`
      + `        && privateTestKeyUpdateCommonOk(assignmentId, resource.data, request.resource.data)\n`
      + `        && ${validator}\n`
      + `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`;
    oldStage += 1;
  }
  const block = `    match /private_test_keys/{assignmentId} {\n`
    + `      allow get: if isVerifiedTeacher()\n`
    + `        && resource.data.teacherUid == request.auth.uid\n`
    + `        && resource.data.assignmentId == assignmentId;\n`
    + `      allow list: if false;\n`
    + `      allow create: if isVerifiedTeacher()\n`
    + `        && request.resource.data.setupStage == 1\n`
    + `        && request.resource.data.teacherUid == request.auth.uid\n`
    + `        && privateTestKeyCreateOk(assignmentId, request.resource.data)${createExtra}\n`
    + `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`
    + updates
    + `      allow delete: if isVerifiedTeacher()\n`
    + `        && resource.data.teacherUid == request.auth.uid\n`
    + `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`
    + `    }\n\n`;
  const start = rules.indexOf('    match /private_test_keys/{assignmentId} {');
  const end = rules.indexOf('    // Raw student answers.', start);
  if (start < 0 || end < 0) throw new Error('key match block not found');
  return { rules: rules.slice(0, start) + block + rules.slice(end), finalStage };
}

function dynamicRules(source, size, parity = false) {
  let rules = withKeyChunkSize(withQuestionChunkSize(source, size), size);
  const finalStage = (parity ? 2 * (20 / size) : 20 / size) + 1;
  rules = rules.replace('key.data.setupStage == 9', `key.data.setupStage == ${finalStage}`);
  const common = `        && isVerifiedTeacher()\n`
    + `        && exists(/databases/$(database)/documents/private_test_keys/$(assignmentId))\n`
    + `        && resource.data.teacherUid == request.auth.uid\n`
    + `        && request.resource.data.teacherUid == request.auth.uid\n`
    + `        && privateTestKeyUpdateCommonOk(assignmentId, resource.data, request.resource.data)\n`;
  const endAssignment = `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`;
  let updates = '';
  if (parity) {
    updates += `      allow update: if resource.data.setupStage % 2 == 1\n`
      + `        && request.resource.data.setupStage == resource.data.setupStage + 1\n`
      + `        && resource.data.setupStage >= 1 && resource.data.setupStage <= ${20 - size + 1}\n`
      + common
      + `        && privateQuestionChunkOk(request.resource.data.questionPayload, resource.data.setupStage - 1)\n`
      + endAssignment;
    updates += `      allow update: if resource.data.setupStage % 2 == 0\n`
      + `        && request.resource.data.setupStage == resource.data.setupStage + 1\n`
      + `        && resource.data.setupStage >= 2 && resource.data.setupStage <= ${20}\n`
      + common
      + `        && privateKeyChunkAligned(request.resource.data.questionPayload.questions, request.resource.data.questions, resource.data.setupStage - 2)\n`
      + endAssignment;
  } else {
    updates += `      allow update: if resource.data.setupStage >= 1 && resource.data.setupStage <= ${20 / size}\n`
      + `        && request.resource.data.setupStage == resource.data.setupStage + 1\n`
      + common
      + `        && privateQuestionChunkOk(request.resource.data.questionPayload, (resource.data.setupStage - 1) * ${size})\n`
      + `        && privateKeyChunkAligned(request.resource.data.questionPayload.questions, request.resource.data.questions, (resource.data.setupStage - 1) * ${size})\n`
      + endAssignment;
  }
  const block = `    match /private_test_keys/{assignmentId} {\n`
    + `      allow get: if isVerifiedTeacher()\n`
    + `        && resource.data.teacherUid == request.auth.uid\n`
    + `        && resource.data.assignmentId == assignmentId;\n`
    + `      allow list: if false;\n`
    + `      allow create: if isVerifiedTeacher()\n`
    + `        && request.resource.data.setupStage == 1\n`
    + `        && request.resource.data.teacherUid == request.auth.uid\n`
    + `        && privateTestKeyCreateOk(assignmentId, request.resource.data)\n`
    + `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`
    + updates
    + `      allow delete: if isVerifiedTeacher()\n`
    + `        && resource.data.teacherUid == request.auth.uid\n`
    + `        && !exists(/databases/$(database)/documents/test_assignments/$(assignmentId));\n`
    + `    }\n\n`;
  const start = rules.indexOf('    match /private_test_keys/{assignmentId} {');
  const end = rules.indexOf('    // Raw student answers.', start);
  if (start < 0 || end < 0) throw new Error('key match block not found');
  return { rules: rules.slice(0, start) + block + rules.slice(end), finalStage };
}

const slimBase = withSlimUpdateCommon(base);
const variants = [
  ...[1, 2, 4].map((size) => {
    const dynamic = dynamicRules(slimBase, size, false);
    return { name: `combined-${size}-slim`, rules: dynamic.rules, stages: dynamic.finalStage, isolated: false };
  }),
];

async function runVariant(variant, index) {
  const { name, rules, stages, isolated = true } = variant;
  const projectId = `demo-private-bench-${index}`;
  const env = await initializeTestEnvironment({ projectId, firestore: { rules } });
  const teacher = () => env.authenticatedContext('teacher', { email: 'teacher@aii.edu.kh', email_verified: true }).firestore();
  const results = [];
  const operation = async (label, promise) => {
    try { await promise; results.push(`${label}=OK`); }
    catch (error) {
      const message = String(error.message || error).replace(/\s+/g, ' ');
      const lines = [...message.matchAll(/for '(?:create|update|delete)' @ (L\d+)/g)].map((match) => match[1]);
      results.push(`${label}=${message.includes('maximum of 1000') ? 'CAP' : 'ERR'}${lines.length ? `(${lines.join(',')})` : ` ${message.slice(0, 90)}`}`);
    }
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
    if (isolated && (name.startsWith('protocol') || name.startsWith('combined') || name.startsWith('parity'))) {
      // Seed each old stage with rules disabled so every transition is measured
      // independently, rather than inheriting an earlier failed write.
      for (let stage = 2; stage <= stages; stage += 1) {
        const transitionId = `w5-${index}-${stage}`;
        const transitionKey = keyFixture(transitionId, payload);
        await env.withSecurityRulesDisabled(async (context) => {
          await setDoc(doc(context.firestore(), 'private_test_keys', transitionId), { ...transitionKey, setupStage: stage - 1 });
        });
        await operation(`update${stage}`, setDoc(doc(teacher(), 'private_test_keys', transitionId), { ...transitionKey, setupStage: stage }));
      }
    } else {
      for (let stage = 2; stage <= stages; stage += 1) {
        await operation(`update${stage}`, setDoc(ref, { ...key, setupStage: stage }));
      }
    }
    if (!isolated) {
      await operation('publish', setDoc(doc(teacher(), 'test_assignments', id), assignmentFixture(id, payload)));
    }
    const badPayload = payloadFixture();
    badPayload.questions[0].gid = 'not-a-group';
    const bad = keyFixture(`w5-bad-${index}`, badPayload);
    const badRef = doc(teacher(), 'private_test_keys', `w5-bad-${index}`);
    await operation('bad-create1', setDoc(badRef, { ...bad, setupStage: 1 }));
    await operation('bad-update2', setDoc(badRef, { ...bad, setupStage: 2 }));
    const nullPayload = payloadFixture();
    nullPayload.meta.icon = null;
    const nil = keyFixture(`w5-null-${index}`, nullPayload);
    await operation('null-create1', setDoc(doc(teacher(), 'private_test_keys', `w5-null-${index}`), { ...nil, setupStage: 1 }));
  } catch (error) {
    results.push(`SETUP=${String(error.message || error).replace(/\s+/g, ' ').slice(0, 180)}`);
  } finally {
    try { await env.cleanup(); } catch { /* best effort */ }
  }
  console.log(`BENCH ${JSON.stringify({ name, stages, results })}`);
}

for (let i = 0; i < variants.length; i += 1) {
  try { await runVariant(variants[i], i); }
  catch (error) { console.log(`BENCH ${JSON.stringify({ name: variants[i].name, setupError: String(error.message || error).slice(0, 300) })}`); }
}
process.exitCode = 1;
