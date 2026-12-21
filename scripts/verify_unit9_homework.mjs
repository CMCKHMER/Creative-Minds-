// Verify the standalone classroom homework pages without a live Firebase
// project. Run from the repository root with:
//   node scripts/verify_unit9_homework.mjs
// The mock covers independent share locking, teacher preview, original-PDF
// access, grading (including multi-part answers), name/date validation,
// printing, and the drill_attempts payload used by the teacher score sheet.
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
  ['public/rfc3/unit-9-vocab-assignment.html', 15, {
    'u9v-q13': 'We went to the science museum to explore the dinosaur exhibit.',
    'u9v-q14': 'With a VR headset, students can visit places a long distance away.',
    'u9v-q15': 'Our teacher lets us sit wherever we want during silent reading.',
  }],
  ['public/rfc3/unit-10-reading-vocab-practice.html', 15, {
    'u10r-q13': 'Although it rained all morning, our class still visited the museum.',
    'u10r-q14': 'The photographer displayed her best photograph at the weekend exhibition.',
    'u10r-q15': "Asking for permission before sharing a friend's photograph helps protect their identity.",
  }],
  ['public/rfc3/unit-10-vocab-assignment.html', 15, {
    'u10v-q13': "The detective checked the photograph to confirm the suspect's identity.",
    'u10v-q14': "You should not risk damaging your neighbor's property when playing ball.",
    'u10v-q15': 'It is dangerous to ride a bike at night without a light.',
  }],
  ['public/rfc3/unit-11-reading-vocab-practice.html', 15, {
    'u11r-q13': 'After the contest ended, all the builders celebrated together.',
    'u11r-q14': 'I like to draw a portrait of my dog using colored pencils.',
    'u11r-q15': 'My favorite desk in our classroom is made of smooth wood.',
  }],
];
const newPdfFiles = new Set([
  'public/rfc3/unit-9-vocab-assignment.pdf',
  'public/rfc3/unit-10-reading-vocab-practice.pdf',
  'public/rfc3/unit-10-vocab-assignment.pdf',
  'public/rfc3/unit-11-reading-vocab-practice.pdf',
]);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failures = 0;
function check(ok, label, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}
function answerKeys(question) {
  const keys = [];
  for (let index = 0; ; index += 1) {
    const key = question.getAttribute(index === 0 ? 'data-answer' : `data-answer${index + 1}`);
    if (key === null) break;
    keys.push(key);
  }
  return keys.filter(Boolean);
}

const shareDocs = new Set();
const drillSlugs = new Set();
for (const [file, total, writing] of files) {
  const html = readFileSync(resolve(ROOT, file), 'utf8');
  const originalPdf = file.replace(/\.html$/, '.pdf');
  const hasOriginalPdf = newPdfFiles.has(originalPdf);
  if (hasOriginalPdf) {
    const pdf = readFileSync(resolve(ROOT, originalPdf));
    check(pdf.subarray(0, 5).toString() === '%PDF-', `${originalPdf}: preserved original PDF is readable`);
    check(html.includes(`href="./${originalPdf.split('/').pop()}"`), `${file}: links its original printable PDF`);
  }

  const dom = new JSDOM(html, { runScripts: 'outside-only', url: 'https://example.test/' + file });
  const { window } = dom;
  const { document } = window;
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
  let printed = 0;
  window.print = () => { printed += 1; };
  const scripts = [...document.scripts];
  window.eval(scripts[scripts.length - 2].textContent); // config + write checks
  window.eval(scripts[scripts.length - 1].textContent); // runtime
  await sleep(30);
  const config = window.CMC_HOMEWORK_CONFIG;
  shareDocs.add(config.shareDoc);
  drillSlugs.add(config.slug);
  check(config.slug === file.split('/').pop(), `${file}: config uses its own drill slug`);
  check(config.shareDoc.startsWith('hw-kid'), `${file}: config has an individual share document`, config.shareDoc);
  check(document.getElementById('homework').hidden === false, `${file}: shared student can open`);
  check(document.getElementById('teacherKey').hidden === true, `${file}: student key stays hidden`);
  const pdfButton = document.getElementById('pdfBtn');
  if (hasOriginalPdf) {
    check(pdfButton && pdfButton.hidden === true, `${file}: student cannot open key-bearing original PDF`);
    check(document.getElementById('teacherKey').querySelectorAll('tbody tr').length === total, `${file}: supplied teacher key has ${total} rows`);
  } else {
    check(pdfButton === null, `${file}: no new original-PDF control on older page`);
  }
  check(document.querySelectorAll('#homework .q, #homework .write-task').length === total, `${file}: has ${total} questions`);
  document.getElementById('printBtn').click();
  check(printed === 1, `${file}: Print interactive button works`);

  // Fill every objective answer with its first accepted value. This includes
  // Unit 9 Q10's three fields (base word, suffix, and meaning).
  for (const q of document.querySelectorAll('#homework .q')) {
    const fields = [...q.querySelectorAll('input:not([type="radio"]):not([type="checkbox"]), textarea, select')];
    const keys = answerKeys(q);
    if (fields.length) fields.forEach((field, i) => {
      field.value = (keys[i] || keys[0] || '').split('|')[0];
      field.dispatchEvent(new window.Event('input', { bubbles: true }));
    });
    else if (keys.length) {
      const radio = q.querySelector(`input[type="radio"][value="${keys[0].split('|')[0]}"]`);
      if (radio) radio.checked = true;
    }
  }
  for (const [id, value] of Object.entries(writing)) {
    const el = document.getElementById(id);
    check(!!el, `${file}: writing response field ${id} exists`);
    if (!el) continue;
    el.value = value;
    el.dispatchEvent(new window.Event('input', { bubbles: true }));
  }
  document.getElementById('checkBtn').click();
  const score = document.querySelector('#homework .score-line').textContent;
  check(score === `${total} / ${total} points`, `${file}: perfect answers score ${total}/${total}`, score);
  document.getElementById('studentName').value = 'Sok Dara';
  document.getElementById('homeworkDate').value = '2026-12-18';
  document.getElementById('submitBtn').click();
  await sleep(40);
  const body = posts.at(-1);
  check(!!body && body.drillSlug.stringValue === file.split('/').pop(), `${file}: submit uses its own drill slug`, body?.drillSlug?.stringValue);
  check(body?.drillSource?.stringValue === 'rfc3', `${file}: submit keeps the RFC3 score-sheet source`);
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

  // Teacher preview bypasses the share lock and reveals only teacher material.
  shared = false; teacher = true;
  window.dispatchEvent(new window.Event('focus'));
  await sleep(30);
  check(document.getElementById('homework').hidden === false && document.getElementById('teacherKey').hidden === false, `${file}: teacher preview and key`);
  if (hasOriginalPdf) check(pdfButton.hidden === false, `${file}: teacher can open original PDF for printing`);

  // Closing the individual share document hides the page again for students.
  teacher = false;
  window.dispatchEvent(new window.Event('focus'));
  await sleep(30);
  check(document.getElementById('homework').hidden === true && document.getElementById('hwGate').hidden === false, `${file}: closed share document locks content`);
  dom.window.close();
}
check(shareDocs.size === files.length, `all ${files.length} pages have independent share documents`);
check(drillSlugs.size === files.length, `all ${files.length} pages have independent drill slugs`);

// The source student PDF skips Q12; the HTML must say so rather than pretending
// the question was present in the original student pages.
{
  const file = 'public/rfc3/unit-10-vocab-assignment.html';
  const dom = new JSDOM(readFileSync(resolve(ROOT, file), 'utf8'));
  const text = dom.window.document.getElementById('homework').textContent;
  check(text.includes('Q12 is reconstructed from the teacher key because the supplied student PDF omits it'), 'Unit 10 vocabulary Q12 reconstruction is explicitly labelled');
  check(text.includes('It is dangerous to ride a bike at night without a light. / Although the test was hard, I tried my best.'), 'Unit 10 vocabulary teacher key preserves both supplied Q15 samples');
  dom.window.close();
}

process.exit(failures ? 1 : 0);
