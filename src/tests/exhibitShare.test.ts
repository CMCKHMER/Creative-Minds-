// @vitest-environment jsdom
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const shareRuntime = readFileSync(resolve(root, 'public/subjects/exhibit-share.js'), 'utf8');
const archivePages = [
  ['angkor-wat-3d.html', 'angkor-wat'], ['before-angkor.html', 'before-angkor'],
  ['cambodia-flag-3d.html', 'cambodia-flag'], ['cambodia-history.html', 'khmer-history-hub'],
  ['cambodia-map-3d.html', 'cambodia-map'], ['independence-monument-3d.html', 'independence-monument'],
  ['khmer-time-archive.html', 'khmer-time-archive'], ['memory-archive-1975-1979.html', 'memory-archive'],
  ['national-museum-3d.html', 'national-museum'], ['origins-data-lab.html', 'origins-data-lab'],
  ['origins-deep-time.html', 'origins-deep-time'], ['oudong-royal-lab.html', 'oudong-lab'],
  ['phnom-penh-3d.html', 'phnom-penh-map'], ['preah-vihear-3d.html', 'preah-vihear'],
  ['royal-palace-3d.html', 'royal-palace'], ['sambor-prei-kuk.html', 'sambor-prei-kuk'],
  ['wat-phnom-3d.html', 'wat-phnom'],
];
const siteBase = 'https://cmckhmer.github.io/Creative-Minds-';

describe('heritage exhibit sharing controls and page previews', () => {
  it('loads the share controls and page screenshot metadata on all 17 archive routes', () => {
    for (const [file, slug] of archivePages) {
      const html = readFileSync(resolve(root, 'public/subjects', file), 'utf8');
      const page = new DOMParser().parseFromString(html, 'text/html');
      expect(html, file).toContain('<script defer src="./exhibit-share.js"></script>');
      const canonical = `${siteBase}/subjects/${file}`;
      const imageUrl = `${siteBase}/images/archive-page-previews/${slug}.jpg`;
      expect(page.querySelector('link[rel="canonical"]')?.getAttribute('href')).toBe(canonical);
      expect(page.querySelector<HTMLMetaElement>('meta[property="og:url"]')?.content).toBe(canonical);
      expect(page.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content).toBe(imageUrl);
      expect(page.querySelector<HTMLMetaElement>('meta[property="og:image:type"]')?.content).toBe('image/jpeg');
      expect(page.querySelector<HTMLMetaElement>('meta[property="og:image:width"]')?.content).toBe('1200');
      expect(page.querySelector<HTMLMetaElement>('meta[property="og:image:height"]')?.content).toBe('630');
      expect(page.querySelector<HTMLMetaElement>('meta[name="twitter:card"]')?.content).toBe('summary_large_image');
      expect(page.querySelector<HTMLMetaElement>('meta[name="twitter:image"]')?.content).toBe(imageUrl);
      const imagePath = resolve(root, 'public/images/archive-page-previews', `${slug}.jpg`);
      expect(existsSync(imagePath), `${slug} screenshot`).toBe(true);
      expect(readFileSync(imagePath).byteLength, `${slug} screenshot size`).toBeGreaterThan(20_000);
    }
  });

  it('offers major social and education destinations, TikTok, native share, and copy', () => {
    for (const destination of ['Telegram', 'WhatsApp', 'Facebook', 'X', 'LinkedIn', 'Reddit', 'Pinterest', 'Google Classroom', 'Microsoft Teams', 'Email', 'TikTok', 'More apps…', 'Copy page link']) {
      expect(shareRuntime).toContain(destination);
    }
    expect(shareRuntime).toContain('https://classroom.google.com/share?url=');
    expect(shareRuntime).toContain('navigator.share({ title, text: description || title, url })');
    expect(shareRuntime).toContain('navigator.clipboard.writeText(value)');
    expect(shareRuntime).toContain('meta[property="og:image"]');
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

  it('hands the page URL to TikTok through the native share sheet when available', async () => {
    const page = new DOMParser().parseFromString(
      '<!doctype html><html><head><title>Wat Phnom</title></head><body><h1>Wat Phnom</h1></body></html>',
      'text/html',
    );
    const location = { href: 'https://example.edu/subjects/wat-phnom-3d.html#history' };
    let sharedPayload: { title?: string; text?: string; url?: string } | undefined;
    runInNewContext(shareRuntime, {
      document: page,
      window: { location },
      navigator: { share: async (payload: typeof sharedPayload) => { sharedPayload = payload; } },
      MutationObserver,
    });
    page.querySelector<HTMLButtonElement>('#exhibit-page-share [aria-label*="TikTok"]')!.click();
    await new Promise((resolveTick) => setTimeout(resolveTick, 0));
    expect(sharedPayload?.title).toBe('Wat Phnom');
    expect(sharedPayload?.url).toBe('https://example.edu/subjects/wat-phnom-3d.html');
  });
});
