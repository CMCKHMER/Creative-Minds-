// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';

const { JSDOM } = createRequire(import.meta.url)('jsdom');
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const gate = read('public/assets/js/cmc-auth-gate.js');
const deck = read('public/teacher-command-center.html');

describe('Teacher Command Center navigation guard', () => {
  it('installs a teacher guard on the standalone page', () => {
    expect(deck).toMatch(/<body>\s*<!--[\s\S]*?-->\s*<script>CMC_GATE\.guard\('teacher'/);
    expect(deck).toContain('static HTML remains public');
  });

  it.each([
    { role: '', expires: 0, allowed: false },
    { role: 'student', expires: Date.now() + 60_000, allowed: false },
    { role: 'teacher', expires: Date.now() - 60_000, allowed: false },
    { role: 'teacher', expires: Date.now() + 60_000, allowed: true },
  ])('handles $role access with the stored session', ({ role, expires, allowed }) => {
    const dom = new JSDOM('<!doctype html><html><head></head><body><main>Deck</main></body></html>', {
      url: 'https://example.test/teacher-command-center.html', runScripts: 'outside-only',
    });
    if (role) {
      dom.window.localStorage.setItem('cmc-student-token', 'local-test-token');
      dom.window.localStorage.setItem('cmc-student-uid', 'local-test-user');
      dom.window.localStorage.setItem('cmc-student-role', role);
      dom.window.localStorage.setItem('cmc-student-verified', '1');
      dom.window.localStorage.setItem('cmc-student-token-expires', String(expires));
    }
    dom.window.eval(gate);
    expect(dom.window.CMC_GATE.guard('teacher')).toBe(allowed);
    expect(Boolean(dom.window.document.getElementById('cmc-account-gate-overlay'))).toBe(!allowed);
    dom.window.close();
  });
});
