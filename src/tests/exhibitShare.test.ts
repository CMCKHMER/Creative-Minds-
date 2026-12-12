// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const shareRuntime = readFileSync(resolve(root, 'public/subjects/exhibit-share.js'), 'utf8');
const exhibitPages = [
  'angkor-wat-3d.html', 'cambodia-flag-3d.html', 'cambodia-map-3d.html',
  'independence-monument-3d.html', 'national-museum-3d.html', 'phnom-penh-3d.html',
  'preah-vihear-3d.html', 'royal-palace-3d.html', 'wat-phnom-3d.html', 'origins-data-lab.html',
];

describe('heritage exhibit sharing controls', () => {
  it('loads a shared sharing utility on every standalone 3D exhibit', () => {
    for (const file of exhibitPages) {
      const html = readFileSync(resolve(root, 'public/subjects', file), 'utf8');
      expect(html, file).toContain('<script defer src="./exhibit-share.js"></script>');
    }
    const museum = readFileSync(resolve(root, 'public/subjects/national-museum-3d.html'), 'utf8');
    expect(museum).toContain('id="museumShareTarget"');
    expect(museum).toContain('data-share-title="National Museum of Cambodia"');
  });

  it('offers major social and education destinations plus native share and copy', () => {
    for (const destination of ['Telegram', 'WhatsApp', 'Facebook', 'X', 'LinkedIn', 'Reddit', 'Pinterest', 'Google Classroom', 'Microsoft Teams', 'Email', 'More apps…', 'Copy for Classroom / LMS']) {
      expect(shareRuntime).toContain(destination);
    }
    expect(shareRuntime).toContain('https://classroom.google.com/share?url=');
    expect(shareRuntime).toContain('navigator.share({ title, text: description || title, url })');
    expect(shareRuntime).toContain('navigator.clipboard.writeText(value)');
  });

  it('shares the currently selected card title and description and supports keyboard-accessible toggling', () => {
    const page = new DOMParser().parseFromString(
      '<!doctype html><html><head></head><body><aside id="ppLandmarkCard"><h2 id="ppCardTitle">Wat Phnom</h2><p id="ppCardDesc">A historic Phnom Penh landmark.</p></aside></body></html>',
      'text/html',
    );
    const location = { href: 'https://example.edu/subjects/phnom-penh-3d.html#wat-phnom' };
    runInNewContext(shareRuntime, {
      document: page,
      window: { location },
      navigator: {},
      MutationObserver,
    });

    const toggle = page.querySelector<HTMLButtonElement>('.exhibit-share__toggle')!;
    expect(toggle).not.toBeNull();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const telegram = page.querySelector<HTMLAnchorElement>('[aria-label="Share exhibit using Telegram"]')!;
    expect(telegram.href).toContain('t.me/share/url');
    expect(decodeURIComponent(telegram.href)).toContain('Wat Phnom');
    expect(decodeURIComponent(telegram.href)).toContain('historic Phnom Penh landmark');
    expect(decodeURIComponent(telegram.href)).toContain('https://example.edu/subjects/phnom-penh-3d.html');
    expect(page.querySelector('[aria-label="Share exhibit using Google Classroom"]')).not.toBeNull();
  });
});
