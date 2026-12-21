// Verify the three Unit 9 standalone homework pages without a live Firebase
// project. Run from the repository root with: node scripts/verify_unit9_homework.mjs
// The mock covers share locking, teacher preview, grading, name/date validation,
// and the drill_attempts payload used by the existing teacher score sheet.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const ROOT = resolve(process.cwd());

const files = [
  ['public/rfc2/unit9-smart-glasses-hw.html', 20, {
    'smart-q18': 'An engineer designs useful machines.',
    'smart-q19': 'A document contains written information.',
    'smart-q20': 'Clear directions help people walk safely.',
  }],
  ['public/rfc3/unit9-related-homework.html', 15, {
    'related-q13': 'You can look around in 360 degrees instead of seeing one flat angle.',
    'related-q14': 'You can tour a museum wherever you have a computer.',
    'related-q15': 'I would visit the Louvre because I want to see the painting.',
  }],
  ['public/rfc3/unit9-reading-vocab-practice.html', 15, {
    'practice-q13': 'Our teacher will allow a presentation in school class.',
    'practice-q14': 'The technology headset shows an artificial room.',
    'practice-q15': 'You can check the distance wherever you travel.',
  }],
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(ok, label, detail = '') { console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ' — ' + detail : ''}`); if (!ok) failures++; }

for (const [file, total, writing] of files) {
  const dom = new JSDOM(readFileSync(resolve(ROOT, file), 'utf8'), { runScripts: 'outside-only', url: 'https://example.test/' + file });
  const { window } = dom;
  const { document } = window;
  // Keep the source PDF's question text and teacher key next to the runtime
  // assertions so a generated-file edit cannot silently change the exercise.
  const posts = [];
  let shared = true;
  let teacher = false;
  window.CMC_GATE = {
    guard: () => true,
    isTeacher: () => teacher,
    session: () => ({ signedIn: false, token: '', uid: '', name: '' }),
  };
  window.fetch = async (url, options = {}) => {
    if (String(url).includes('/biweekly_tests/')) return { ok: true, json: async () => ({ fields: { shared: { booleanValue: shared } } }) };
    if (String(url).includes('/drill_attempts')) { posts.push(JSON.parse(options.body).fields); return { ok: true, status: 200, json: async () => ({}) }; }
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const scripts = [...document.scripts];
  window.eval(scripts[scripts.length - 2].textContent); // config + write checks
  window.eval(scripts[scripts.length - 1].textContent); // runtime
  await sleep(30);
  check(document.getElementById('homework').hidden === false, `${file}: shared student can open`);
  check(document.getElementById('teacherKey').hidden === true, `${file}: student key stays hidden`);
  // Fill every objective answer with its first accepted value.
  for (const q of document.querySelectorAll('#homework .q')) {
    const fields = [...q.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]), textarea, select')];
    const keys = [q.getAttribute('data-answer'), q.getAttribute('data-answer2')].filter(Boolean);
    if (fields.length) fields.forEach((field, i) => { field.value = (keys[i] || keys[0] || '').split('|')[0]; field.dispatchEvent(new window.Event('input', { bubbles: true })); });
    else if (keys.length) { const radio = q.querySelector(`input[type="radio"][value="${keys[0].split('|')[0]}"]`); if (radio) radio.checked = true; }
  }
  for (const [id, value] of Object.entries(writing)) { const el = document.getElementById(id); el.value = value; el.dispatchEvent(new window.Event('input', { bubbles: true })); }
  document.getElementById('checkBtn').click();
  const score = document.querySelector('#homework .score-line').textContent;
  check(score === `${total} / ${total} points`, `${file}: perfect answers score ${total}/${total}`, score);
  document.getElementById('studentName').value = 'Sok Dara';
  document.getElementById('homeworkDate').value = '2026-12-18';
  document.getElementById('submitBtn').click();
  await sleep(40);
  const body = posts.at(-1);
  check(!!body && body.drillSlug.stringValue === file.split('/').pop(), `${file}: submit uses its own drill slug`, body?.drillSlug?.stringValue);
  check(body?.homeworkDate?.stringValue === '2026-12-18' && body?.studentName?.stringValue === 'Sok Dara', `${file}: submit carries name and date`);
  check(body?.correctCount?.integerValue === String(total) && body?.totalCount?.integerValue === String(total), `${file}: submit carries score`);
  check(body?.studentUid?.stringValue === '' && 'nullValue' in body?.classId, `${file}: guest branch shape is valid`);
  // Required fields must prevent a second network submission.
  const before = posts.length;
  document.getElementById('studentName').value = '';
  document.getElementById('homeworkDate').value = '';
  document.getElementById('submitBtn').click();
  await sleep(10);
  check(posts.length === before, `${file}: name/date required before submit`);
  // Teacher preview bypasses the share lock and reveals the teacher key.
  shared = false; teacher = true;
  window.dispatchEvent(new window.Event('focus'));
  await sleep(30);
  check(document.getElementById('homework').hidden === false && document.getElementById('teacherKey').hidden === false, `${file}: teacher preview and key`);
  dom.window.close();
}
// Locked student must stay locked even when the share document is closed.
{
  const file = files[1][0];
  const dom = new JSDOM(readFileSync(resolve(ROOT, file), 'utf8'), { runScripts: 'outside-only', url: 'https://example.test/' + file });
  const { window } = dom; const { document } = window;
  window.CMC_GATE = { guard: () => true, isTeacher: () => false, session: () => ({ signedIn: false }) };
  window.fetch = async () => ({ ok: true, json: async () => ({ fields: { shared: { booleanValue: false } } }) });
  const scripts = [...document.scripts]; window.eval(scripts[scripts.length - 2].textContent); window.eval(scripts[scripts.length - 1].textContent);
  await sleep(30);
  check(document.getElementById('homework').hidden === true && document.getElementById('hwGate').hidden === false, 'closed share document locks content');
  dom.window.close();
}
process.exit(failures ? 1 : 0);
