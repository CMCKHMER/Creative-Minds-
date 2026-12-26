import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Regression guard for the private-test pre-start security gate.
 *
 * The legacy private runtime used to auto-start on load: timer running and
 * a programmatic fullscreen request (silently rejected without a user
 * gesture — and entirely inert on iOS / in-app WebViews). Students never
 * saw the one-attempt / timer / integrity rules before the clock started.
 *
 * The fix gates the start behind a "Before you start" panel + Start button:
 * `startedAt`, the timer and `CMC.fs.enter()` now run inside the click
 * handler. The template (`scripts/make_private_test.mjs`) and every legacy
 * generated page (identified by the inline `fsFields` decoder) must carry
 * the gate and must not contain the old auto-start block. The three Week-5
 * Firestore shells use a separate runtime and are out of scope here.
 */

const OLD_AUTOSTART =
  'startedAt=Date.now();\n      startTimer(assignment.durationMinutes);';

const template = readFileSync('scripts/make_private_test.mjs', 'utf8');
const privatePages = readdirSync('public/biweek-planner/tests/private')
  .filter((name) => name.endsWith('.html'))
  .sort();

function legacyRuntimePages(): Array<{ name: string; html: string }> {
  return privatePages
    .map((name) => ({ name, html: readFileSync(`public/biweek-planner/tests/private/${name}`, 'utf8') }))
    .filter(({ html }) => html.includes('function fsFields'));
}

describe('private page pre-start security gate', () => {
  it('template gates the start behind the Start button (no auto-start)', () => {
    expect(template).not.toContain(OLD_AUTOSTART);
    expect(template).toContain("cmc-start-gate");
    expect(template).toContain("cmc-start-btn");
    expect(template).toContain('Start test');
  });

  it('every legacy private page carries the gate and no auto-start block', () => {
    const pages = legacyRuntimePages();
    expect(pages.length).toBeGreaterThan(0);
    for (const { name, html } of pages) {
      expect(html, name).not.toContain(OLD_AUTOSTART);
      expect(html, name).toContain('cmc-start-gate');
      expect(html, name).toContain('cmc-start-btn');
      expect(html, name).toContain('Before you start');
    }
  });
});

describe('fullscreen lock + integrity warnings', () => {
  const OLD_BLUR = "window.addEventListener('blur',function(){ if(startedAt&&!submitted)integrity.blurs+=1; });";

  it('template: lock overlay present, warnings recorded on the spot, exit on submit', () => {
    for (const marker of ['cmc-fs-lock', 'noteIntegrity(', 'visibilitychange', 'beforeunload', 'contextmenu', 'CMC.fs.exit()']) {
      expect(template, marker).toContain(marker);
    }
    expect(template).not.toContain(OLD_BLUR);
  });

  it('every legacy page: lock overlay + warnings present, old silent blur gone', () => {
    const pages = legacyRuntimePages();
    expect(pages.length).toBeGreaterThan(0);
    for (const { name, html } of pages) {
      expect(html, name).toContain('cmc-fs-lock');
      expect(html, name).toContain('visibilitychange');
      expect(html, name).toContain('beforeunload');
      expect(html, name).not.toContain(OLD_BLUR);
    }
  });
});
