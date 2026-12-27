// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setStoredSiteLang } from '../lib/siteLanguage';

const cardSrc = readFileSync('public/assets/js/cmc-sphere-announce-card.js', 'utf8');

/** Extract a Khmer chrome string straight from the card script. */
function kmString(key: string): string {
  const block = cardSrc.match(/km: \{([\s\S]*?)\n    \}/)?.[1] ?? '';
  return block.match(new RegExp(`${key}: '([^']*)'`))?.[1] ?? '';
}

const fakeDoc = {
  name: 'projects/creative-minds-cambodia/databases/(default)/documents/announcements/abc123',
  fields: {
    title: { stringValue: 'School reopens Monday' },
    body: { stringValue: 'Term two begins for all classes.' },
    authorName: { stringValue: 'Admin' },
    pinned: { booleanValue: false },
    createdAt: { timestampValue: '2026-12-01T00:00:00Z' },
  },
};

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = '';
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({ documents: [fakeDoc] }),
  })));
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  window.localStorage.clear();
});

describe('announcement smart card language', () => {
  it('renders chrome in Khmer when stored, restores English on switch, keeps headline content', async () => {
    window.localStorage.setItem('cm-archive-language', 'km');
    (window as unknown as { eval: (code: string) => void }).eval(cardSrc);

    await vi.waitFor(() => {
      expect(document.querySelector('.cmc-announce-eyebrow')?.textContent).toBe(kmString('eyebrow'));
    });

    const card = document.getElementById('cmc-announce-card');
    expect(card).not.toBeNull();
    // Fetched headline stays exactly as published — only chrome translates.
    expect(document.querySelector('.cmc-announce-title')?.textContent).toBe('School reopens Monday');
    expect(document.querySelector('.cmc-announce-cta')?.textContent).toBe(kmString('cta'));
    expect(document.querySelector('.cmc-announce-close')?.getAttribute('aria-label')).toBe(kmString('dismiss'));
    expect(document.querySelector('.cmc-announce-prev')?.getAttribute('aria-label')).toBe(kmString('prev'));
    expect(card?.getAttribute('aria-label')).toContain(kmString('openLatest'));

    // Same event the header toggle fires: English chrome restored.
    setStoredSiteLang('en');
    expect(document.querySelector('.cmc-announce-eyebrow')?.textContent).toBe('Latest announcements');
    expect(document.querySelector('.cmc-announce-cta')?.textContent).toBe('Open announcements →');
    expect(card?.getAttribute('aria-label')).toBe('Open announcements area. Latest: School reopens Monday');
    expect(document.querySelector('.cmc-announce-title')?.textContent).toBe('School reopens Monday');
  });
});
