// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';
import translations from '../../public/data/khmer-archive-translations.json';

const root = resolve(__dirname, '../..');
const shareRuntime = readFileSync(resolve(root, 'public/subjects/exhibit-share.js'), 'utf8');
const exhibitPages = translations.pages.map((page) => page.route.split('#', 1)[0].replace(/^\.\//, ''));

describe('heritage exhibit sharing controls', () => {
  it('loads page-wide sharing controls on all 17 linked archive routes', () => {
    for (const file of exhibitPages) {
      const html = readFileSync(resolve(root, 'public/subjects', file), 'utf8');
      expect(html, file).toContain('<script defer src="./exhibit-share.js"></script>');
    }
    const museum = readFileSync(resolve(root, 'public/subjects/national-museum-3d.html'), 'utf8');
    expect(museum).toContain('id="museumShareTarget"');
    expect(museum).toContain('data-share-title="National Museum of Cambodia"');
  });

  it('offers major social and education destinations plus native share and copy', () => {
    for (const destination of ['Telegram', 'WhatsApp', 'Facebook', 'X', 'LinkedIn', 'Reddit', 'Pinterest', 'Google Classroom', 'Microsoft Teams', 'Email', 'TikTok', 'More apps…', 'Copy for Classroom / LMS', 'Share page']) {
      expect(shareRuntime).toContain(destination);
    }
    expect(shareRuntime).toContain('https://classroom.google.com/share?url=');
    expect(shareRuntime).toContain('navigator.share({ title, text: description || title, url })');
    expect(shareRuntime).toContain('navigator.clipboard.writeText(value)');
  });

  it('publishes a colorful, crawler-readable social thumbnail for each route', () => {
    expect(translations.pages).toHaveLength(17);
    for (const route of translations.pages) {
      const file = route.route.split('#', 1)[0].replace(/^\.\//, '');
      const html = readFileSync(resolve(root, 'public/subjects', file), 'utf8');
      const document = new DOMParser().parseFromString(html, 'text/html');
      const recordId = route.recordId;
      const image = `https://cmckhmer.github.io/Creative-Minds-/images/archive-og/${recordId}.jpg`;
      expect(document.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content, recordId).toBe(image);
      expect(document.querySelector<HTMLMetaElement>('meta[property="og:image:width"]')?.content).toBe('1200');
      expect(document.querySelector<HTMLMetaElement>('meta[property="og:image:height"]')?.content).toBe('630');
      expect(document.querySelector<HTMLMetaElement>('meta[property="og:image:alt"]')?.content).toContain('Colorful illustrated preview');
      expect(document.querySelector<HTMLMetaElement>('meta[name="twitter:card"]')?.content).toBe('summary_large_image');
      expect(document.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')?.content).toBe(image);
      expect(existsSync(resolve(root, 'public/images/archive-og', `${recordId}.jpg`)), `${recordId} thumbnail`).toBe(true);
    }
  });

  it('offers TikTok through the device share sheet and page-level share controls', async () => {
    const page = new DOMParser().parseFromString(
      '<!doctype html><html><head><meta property="og:title" content="Archive Page"><meta name="description" content="A heritage route."></head><body><h1>Archive Page</h1></body></html>',
      'text/html',
    );
    const share = vi.fn().mockResolvedValue(undefined);
    const location = { href: 'https://example.edu/subjects/archive.html' };
    runInNewContext(shareRuntime, { document: page, window: { location }, navigator: { share }, MutationObserver });
    const toggle = page.querySelector<HTMLButtonElement>('.exhibit-page-share__toggle')!;
    toggle.click();
    const tiktok = page.querySelector<HTMLButtonElement>('#exhibit-page-share button[aria-label*="TikTok"]')!;
    expect(tiktok).not.toBeNull();
    await tiktok.click();
    await new Promise((resolveTick) => setTimeout(resolveTick, 0));
    expect(share).toHaveBeenCalledWith({ title: 'Archive Page', text: 'Archive Page — A heritage route.', url: 'https://example.edu/subjects/archive.html' });
    expect(page.querySelector('.exhibit-page-share__status')?.textContent).toContain('Choose TikTok');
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
    const pageShare = page.querySelector<HTMLElement>('#exhibit-page-share');
    expect(pageShare).not.toBeNull();
    expect(pageShare?.querySelector('.exhibit-page-share__toggle')?.textContent).toContain('Share page');
    expect(pageShare?.querySelector('button[aria-label*="TikTok"]')?.textContent).toBe('TikTok');
  });
});
