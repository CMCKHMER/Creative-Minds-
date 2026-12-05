// @vitest-environment jsdom
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const deck = new DOMParser().parseFromString(readFileSync(resolve(root, 'public/teacher-command-center.html'), 'utf8'), 'text/html');

const subjects = [
  { title: 'Cambodia History', path: 'subjects/cambodia-history.html' },
  { title: 'Math', path: 'subjects/math.html' },
];

describe('Starship Bridge subject spaces', () => {
  it('keeps existing destinations and links each new subject to a real page', () => {
    const bridge = deck.querySelector('nav[aria-label="Bridge displays"]')!;
    const links = [...bridge.querySelectorAll('a')];
    expect(links).toHaveLength(5);
    expect(links.slice(0, 3).map(link => link.getAttribute('href'))).toEqual(['./#live-results', './?core=1', './#toefl-itp-planner']);
    for (const subject of subjects) {
      const link = links.find(item => item.querySelector('b')?.textContent === subject.title);
      expect(link?.getAttribute('href')).toBe(`./${subject.path}`);
      expect(existsSync(resolve(root, 'public', subject.path))).toBe(true);
    }
  });

  for (const subject of subjects.filter(item => item.title === 'Math')) {
    it(`${subject.title} has a working return link and honest content placeholders`, () => {
      const path = resolve(root, 'public', subject.path);
      const html = readFileSync(path, 'utf8');
      const page = new DOMParser().parseFromString(html, 'text/html');
      expect(page.querySelector('h1')?.textContent).toBe(subject.title);
      expect(page.querySelector('a.back')?.getAttribute('href')).toBe('../teacher-command-center.html');
      expect(page.querySelector('a.hero-link')?.getAttribute('href')).toBe('#subject-content');
      expect(page.querySelector('#subject-content')).not.toBeNull();
      expect([...page.querySelectorAll('.card h3')].map(h => h.textContent)).toEqual(['Lessons', 'Resources', 'Activities']);
      expect(page.querySelector('#subject-content')?.textContent).toContain('will be added here');
      expect(html).toContain('../assets/images/math-horizon.webp');
      expect(existsSync(resolve(root, 'public/assets/images/math-horizon.webp'))).toBe(true);
      expect(existsSync(resolve(root, 'public/subjects/subject.css'))).toBe(true);
    });
  }
  it('opens the Khmer Time Archive with local 3D assets and a real return link', () => {
    const html = readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('h1')?.textContent).toContain('KHMER TIME ARCHIVE');
    expect(page.querySelector('#backToCommandBtn')?.getAttribute('href')).toBe('../teacher-command-center.html');
    expect(page.querySelector('#enterTimelineBtn')?.getAttribute('href')).toBe('#journey-threshold');
    expect(page.querySelector('#beginJourneyHint')?.getAttribute('href')).toBe('#subject-content');
    expect(page.querySelector('#subject-content')?.textContent).toContain('Explore Origins now');
    expect(page.querySelector('.era-node-btn[data-era="ORIGINS"]')?.getAttribute('href')).toBe('./origins.html');
    expect(page.querySelectorAll('.era-node-btn')).toHaveLength(7);
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('link[href="./khmer-archive-utilities.css"]')).not.toBeNull();
    expect(existsSync(resolve(root, 'public/assets/vendor/three-r128.min.js'))).toBe(true);
    expect(existsSync(resolve(root, 'public/subjects/khmer-archive-utilities.css'))).toBe(true);
    expect(html).not.toContain('https://cdn.tailwindcss.com');
    expect(html).not.toContain('cdnjs.cloudflare.com');
    expect(html).not.toContain('Command Center Navigation Link Ready');
  });

  it('keeps theme and era controls working when WebGL is unavailable', () => {
    const html = readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    const scripts = [...page.querySelectorAll('script')];
    const runtime = scripts.at(-1)?.textContent ?? '';
    const listeners = new Map<string, () => void>();
    const fakeWindow = {
      matchMedia: () => ({ matches: false }),
      addEventListener: (event: string, fn: () => void) => listeners.set(event, fn),
      innerWidth: 375, innerHeight: 800,
    };
    const settings = new Map<string, string>();
    runInNewContext(runtime, {
      window: fakeWindow, document: page, performance: { now: () => 0 },
      localStorage: { setItem: (key: string, value: string) => settings.set(key, value) },
      console: { warn: () => {} },
    });
    listeners.get('load')?.(); // No THREE/WebGL: fallback must not disable UI.
    page.querySelector<HTMLButtonElement>('.era-node-btn[data-era="EARLY KINGDOMS"]')!.click();
    expect(page.querySelector('#selectedEraReadout')?.textContent).toContain('EARLY KINGDOMS');
    page.querySelector<HTMLButtonElement>('#themeToggleBtn')!.click();
    expect(page.documentElement.dataset.theme).toBe('light');
    expect(settings.get('cmc-theme')).toBe('light');
    page.querySelector<HTMLButtonElement>('.guide-pill[data-pathway="Places"]')!.click();
    expect(page.querySelector('#guideGreetingText')?.textContent).toContain('Places');
  });

  it('opens Origins from the timeline and keeps the explorer interactive if charts fail', () => {
    const html = readFileSync(resolve(root, 'public/subjects/origins.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('a[href="./cambodia-history.html#eraNodeList"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')?.textContent).toContain('not yet been independently verified');
    expect(page.querySelector('script[src="../assets/vendor/chart-4.4.8.umd.js"]')).not.toBeNull();
    expect(existsSync(resolve(root, 'public/assets/vendor/chart-4.4.8.umd.js'))).toBe(true);
    expect(existsSync(resolve(root, 'public/subjects/origins-utilities.css'))).toBe(true);
    expect(html).not.toContain('https://cdn.tailwindcss.com');
    expect(html).not.toContain('https://cdn.jsdelivr.net');
    for (const canvas of page.querySelectorAll('canvas')) {
      Object.defineProperty(canvas, 'getContext', { value: () => { throw new Error('canvas unavailable'); } });
    }
    const listeners = new Map<string, () => void>();
    const runtime = [...page.querySelectorAll('script')].at(-1)?.textContent ?? '';
    runInNewContext(runtime, {
      window: { addEventListener: (event: string, fn: () => void) => listeners.set(event, fn) },
      document: page,
      console: { warn: () => {} },
    });
    listeners.get('DOMContentLoaded')?.();
    expect(page.querySelectorAll('.era-tab-btn')).toHaveLength(5);
    expect(page.querySelectorAll('.site-card-btn')).toHaveLength(9);
    page.querySelector<HTMLButtonElement>('.season-btn[data-season="wet"]')!.click();
    expect(page.querySelector('#seasonTag')?.textContent).toContain('Wet');
    page.querySelector<HTMLButtonElement>('.era-tab-btn[data-era-idx="1"]')!.click();
    expect(page.querySelector('.era-tab-btn[data-era-idx="1"]')?.getAttribute('aria-selected')).toBe('true');
    const search = page.querySelector<HTMLInputElement>('#siteSearchInput')!;
    search.value = 'no such site';
    search.dispatchEvent(new Event('input'));
    expect(page.querySelector('#sitesCardGrid')?.textContent).toContain('No archaeological sites matched');
  });

});
