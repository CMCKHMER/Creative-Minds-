// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
const { JSDOM } = createRequire(import.meta.url)('jsdom') as { JSDOM: new (html: string, options: { url: string; runScripts: 'outside-only' }) => { window: Window & typeof globalThis & { eval: (source: string) => unknown; close: () => void } } };
import { describe, expect, it } from 'vitest';

const root = resolve(process.cwd(), 'public');
const gate = readFileSync(resolve(root, 'assets/js/cmc-auth-gate.js'), 'utf8');

describe('public Khmer Time Archive access', () => {
  it('does not require sign-in to view any Khmer archive page', () => {
    for (const path of [
      'subjects/cambodia-history.html',
      'subjects/khmer-time-archive.html',
      'subjects/origins-data-lab.html',
      'subjects/angkor-wat-3d.html',
      'subjects/preah-vihear-3d.html',
      'subjects/royal-palace-3d.html',
      'subjects/national-museum-3d.html',
      'subjects/memory-archive-1975-1979.html',
      'subjects/wat-phnom-3d.html',
      'subjects/phnom-penh-3d.html',
      'subjects/independence-monument-3d.html',
      'subjects/cambodia-flag-3d.html',
      'subjects/cambodia-map-3d.html',
    ]) {
      const html = readFileSync(resolve(root, path), 'utf8');
      expect(html).not.toMatch(/CMC_GATE\.guard\s*\(/);
    }
  });
  it.each(['https://example.edu/', 'https://cmckhmer.github.io/Creative-Minds-/'])('permits guest navigation to the archive at %s without permitting downloads', (base) => {
    const dom = new JSDOM('<!doctype html><body></body>', { url: base + 'teacher-command-center.html', runScripts: 'outside-only' });
    const doc = dom.window.document;
    Object.defineProperty(doc, 'currentScript', { value: { src: base + 'assets/js/cmc-auth-gate.js' }, configurable: true });
    dom.window.eval(gate);
    function blocked(href: string, download = false) {
      const a = doc.createElement('a'); a.href = href;
      if (download) a.setAttribute('download', '');
      doc.body.appendChild(a);
      let reachedBubble = false;
      a.addEventListener('click', event => { reachedBubble = true; event.preventDefault(); });
      a.dispatchEvent(new dom.window.MouseEvent('click', { bubbles: true, cancelable: true }));
      a.remove();
      return !reachedBubble;
    }
    expect(blocked(base + 'subjects/cambodia-history.html')).toBe(false);
    expect(blocked(base + 'subjects/khmer-time-archive.html#modern')).toBe(false);
    expect(blocked(base + 'subjects/origins-data-lab.html')).toBe(false);
    expect(blocked(base + 'subjects/angkor-wat-3d.html#why-angkor-matters')).toBe(false);
    expect(blocked(base + 'subjects/preah-vihear-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/royal-palace-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/national-museum-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/memory-archive-1975-1979.html#/home')).toBe(false);
    expect(blocked(base + 'subjects/phnom-penh-3d.html#chaktomuk-confluence')).toBe(false);
    expect(blocked(base + 'subjects/phnom-penh-3d.html#royal-palace')).toBe(false);
    expect(blocked(base + 'subjects/wat-phnom-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/independence-monument-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/cambodia-flag-3d.html')).toBe(false);
    expect(blocked(base + 'subjects/cambodia-map-3d.html?era=angkor')).toBe(false);
    expect(blocked(base + 'subjects/science.html')).toBe(false);
    expect(blocked(base + 'subjects/science.html', true)).toBe(true);
    expect(blocked(base + 'subjects/khmer-time-archive.html', true)).toBe(true);
    expect(blocked(base + 'subjects/angkor-wat-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/preah-vihear-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/royal-palace-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/national-museum-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/memory-archive-1975-1979.html', true)).toBe(true);
    expect(blocked(base + 'subjects/wat-phnom-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/independence-monument-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/cambodia-flag-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/cambodia-map-3d.html', true)).toBe(true);
    expect(blocked(base + 'subjects/math.html')).toBe(true);
    expect(blocked('https://other.example/subjects/cambodia-history.html')).toBe(true);
    dom.window.close();
  });
});
