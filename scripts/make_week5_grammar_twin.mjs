#!/usr/bin/env node
// make_week5_grammar_twin.mjs — one-off: build the PRIVATE twin for
// week5-grammar ("Grammar: Conditionals & Agreement") so it can join the
// teacher-assignment-only flow with the other 56 drills.
//
// This mirrors scripts/make_private_test.mjs, but WITHOUT the answer-key
// step: week5-grammar's page is SEALED, and opening the seal needs the
// answer-seal private key which is not in this checkout. The student
// payload is answer-free by design (prompt + choices only), so the twin is
// generated from the sealed page directly. The dashboard grades this test
// from the existing test_keys/biweek-week5-grammar document; if it is
// missing, the teacher installs it from the dashboard as before.
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TESTS_DIR = path.join(ROOT, 'public/biweek-planner/tests');
const slug = 'week5-grammar';

const srcPath = path.join(TESTS_DIR, `${slug}.html`);
// The public page is normally on disk; once the migration has deleted it,
// read the committed copy so the twin stays reproducible.
const publicHtml = fs.existsSync(srcPath)
  ? fs.readFileSync(srcPath, 'utf8')
  : execFileSync('git', ['show', `HEAD:${path.relative(ROOT, srcPath)}`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
const twinHtml = fs.readFileSync(path.join(TESTS_DIR, 'private/week2-grammar.html'), 'utf8');

// ── 1. Evaluate the public page's data block (TEST_CONFIG + TEST_BANKS) ──
const blocks = [...publicHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const dataBlock = blocks.find((m) => m[1].includes('window.TEST_CONFIG'));
const engineBlock = blocks.find((m) => m[1].includes('CMC-TEMPLATE-V2'));
if (!dataBlock || !engineBlock) throw new Error(`${slug}: data/engine blocks not found`);

const sandbox = { window: {}, console };
vm.createContext(sandbox);
vm.runInContext(dataBlock[1], sandbox, { filename: `${slug}-data.js` });
const config = sandbox.window.TEST_CONFIG;
const banks = sandbox.window.TEST_BANKS;
if (!config || !banks) throw new Error(`${slug}: TEST_CONFIG / TEST_BANKS missing`);

// ── 2. Answer-free payload — the exact mapping make_private_test.mjs uses ──
const testId = 'biweek-' + slug;
const groups = (config.groups || []).map((g) => ({
  id: g.id, title: g.title, focus: g.focus || '', dirs: g.dirs || '', ...(g.passage ? { passage: g.passage } : {}),
}));
const groupIds = new Set(groups.map((g) => g.id));
const questions = [];
let qnum = 0;
for (const [gid, rows] of Object.entries(banks)) {
  if (!groupIds.has(gid)) continue; // same skip rule as the practice template
  for (const row of rows) {
    qnum += 1;
    const written = row[3] === 'text';
    questions.push({ gid, qnum, prompt: row[0], choices: row[1], ...(written ? { type: 'text' } : {}) });
  }
}
const payload = {
  testId,
  meta: {
    title: config.title,
    kicker: config.kicker,
    icon: config.icon,
    color: config.color,
    instructions: config.instructions,
    transcript: config.transcript || '',
    audio: config.audio ? (/^(?:[a-z][a-z0-9+.-]*:|\/|#|\.\.\/)/i.test(config.audio) ? config.audio : '../' + config.audio.replace(/^\.\//, '')) : '',
    fields: config.fields || [],
  },
  groups,
  questions,
};
const payloadJson = JSON.stringify(payload).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
if (questions.length === 0) throw new Error(`${slug}: payload has no questions`);
if (/"(answer|answers|answerKey|correctAnswer|correct|solution)"/i.test(payloadJson)) {
  throw new Error(`${slug}: payload unexpectedly contains answer-like keys`);
}

// ── 3. The private student runtime, copied verbatim from an existing twin ──
const twinBlocks = [...twinHtml.matchAll(/<script>([\s\S]*?)<\/script>/g)];
const runtimeBlock = twinBlocks.find((m) => m[1].includes('CMC-PRIVATE-TEST-V1'));
if (!runtimeBlock) throw new Error('week2-grammar twin: private runtime block not found');

// ── 4. Assemble the twin: swap data + engine blocks, drop the gate tags ──
let html = publicHtml;
html = html.replace(dataBlock[0], `<script>\nwindow.CMC_PRIVATE_TEST=${payloadJson};\n</script>`);
html = html.replace(engineBlock[0], runtimeBlock[0]);
html = html.replace(/[ \t]*<script src="\.\.\/student-invite\.js[^"]*"><\/script>\n?/, '');
html = html.replace(/[ \t]*<script src="\.\.\/teacher-gate\.js"><\/script>\n?/, '');
// Twin pages live one level deeper than public pages: ../../ is the planner,
// ../../../ is the site root — mirror the paths the other twins use. The
// answer-seal script goes away entirely (a twin holds no answers to unlock).
html = html.replaceAll('src="../../assets/', 'src="../../../assets/');
html = html.replaceAll('href="../../assets/', 'href="../../../assets/');
html = html.replaceAll('../img/', '../../img/');
html = html.replace(/[ \t]*<script src="\.\.\/answer-seal\.js\?v=\d+"><\/script>\n?/, '');
html = html.replace('href="../index.html"', 'href="../../../"');
html = html.replace(/<title>([^<]*)<\/title>/, (m, t) => t.includes('Private') ? m : `<title>${t} — Private (teacher-scored)</title>`);
if (!/name="robots"/.test(html)) {
  html = html.replace('<meta charset="UTF-8">', '<meta charset="UTF-8">\n<meta name="robots" content="noindex" />');
}

// ── 5. Structural sanity: the runtime expects these elements ──
for (const id of ['test-header', 'test-form', 'qmap', 'review-modal', 'rv-review', 'rv-submit']) {
  if (!html.includes(`id="${id}"`)) throw new Error(`${slug}: twin is missing #${id}`);
}

const outPath = path.join(TESTS_DIR, 'private', `${slug}.html`);
fs.writeFileSync(outPath, html);
console.log(`wrote ${path.relative(ROOT, outPath)} — ${questions.length} questions, ${groups.length} group(s): ${groups.map((g) => g.id).join(', ')}`);
