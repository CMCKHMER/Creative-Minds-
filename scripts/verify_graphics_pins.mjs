#!/usr/bin/env node
// Verify every static string literal used in expect(...).toContain() calls of
// scienceLabGraphics.test.ts is really present (or absent for .not) in the lab HTML.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const testSrc = readFileSync(resolve('src/tests/scienceLabGraphics.test.ts'), 'utf8');
const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalModel = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');

// Extract calls of the form expect(X).toContain('lit') / expect(X).not.toContain('lit')
const callRe = /expect\((labHtml|thermalModel)\)(\.not)?\.toContain\((?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")\)/g;
let m, fail = 0, total = 0;
while ((m = callRe.exec(testSrc)) !== null) {
  total++;
  const target = m[1] === 'labHtml' ? labHtml : thermalModel;
  const raw = m[3] !== undefined ? m[3] : m[4];
  const lit = raw.replace(/\\(['"])/g, '$1');
  const present = target.includes(lit);
  const shouldAbsent = Boolean(m[2]);
  const ok = shouldAbsent ? !present : present;
  if (!ok) {
    fail++;
    console.log(`MISS${shouldAbsent ? ' (should be absent!)' : ''}: ${JSON.stringify(lit)}`);
  }
}
console.log(`checked ${total} static pins, ${fail} missing`);
process.exit(fail === 0 ? 0 : 1);
