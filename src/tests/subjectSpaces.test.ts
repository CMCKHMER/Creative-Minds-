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
    expect(page.querySelector('#subject-content')?.textContent).toContain('Explore Origins, Early Kingdoms and Angkor now');
    expect(page.querySelector('.era-node-btn[data-era="ORIGINS"]')?.getAttribute('href')).toBe('./origins.html');
    expect(page.querySelector('.era-node-btn[data-era="EARLY KINGDOMS"]')?.getAttribute('href')).toBe('./origins.html#early');
    expect(page.querySelector('.era-node-btn[data-era="ANGKOR"]')?.getAttribute('href')).toBe('./angkor.html');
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

  it('connects the replacement archive chambers and shares the site theme without WebGL', () => {
    const html = readFileSync(resolve(root, 'public/subjects/origins.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('a[href="./cambodia-history.html#eraNodeList"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')?.textContent).toContain('not yet been independently verified');
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('link[href="./origins-utilities.css?v=2"]')).not.toBeNull();
    expect(html).not.toContain('https://cdn.tailwindcss.com');
    const location = { hash: '#early', href: '', replace: (url: string) => { location.href = url; } };
    const listeners = new Map<string, () => void>();
    const settings = new Map<string, string>();
    const fakeWindow: any = {
      location, matchMedia: () => ({ matches: true }), scrollTo: () => {},
      addEventListener: (event: string, fn: () => void) => listeners.set(event, fn),
    };
    const errors: unknown[] = [];
    const runtime = [...page.querySelectorAll('script')].at(-1)?.textContent ?? '';
    const context: any = {
      window: fakeWindow, document: page, MouseEvent, performance: { now: () => 0 },
      history: { pushState: (_: unknown, __: string, hash: string) => { location.hash = hash; } },
      localStorage: { setItem: (key: string, value: string) => settings.set(key, value) },
      requestAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {},
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) },
    };
    runInNewContext(runtime, context);
    fakeWindow.onload();
    expect(errors).toEqual([]);
    expect(page.querySelector('#chamber-early')?.classList.contains('hidden')).toBe(false);
    expect(page.querySelector('#chamber-origins')?.classList.contains('hidden')).toBe(true);
    context.switchChamber('angkor');
    expect(location.href).toBe('./angkor.html');
    location.hash = '#origins';
    listeners.get('popstate')?.();
    expect(page.querySelector('#chamber-origins')?.classList.contains('hidden')).toBe(false);
    expect(page.querySelectorAll('.archive-map-grid')).toHaveLength(2);
    expect(html).toContain('grid-template-columns: minmax(0, 2fr) minmax(0, 1fr)');
    const hotspot = page.querySelector<SVGElement>('#origins-map .hotspot-btn')!;
    let clicked = false;
    hotspot.addEventListener('click', () => { clicked = true; });
    hotspot.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(clicked).toBe(true);
    context.toggleTheme();
    expect(settings.get('cmc-theme')).toBe('light');
  });

  it('opens the expanded Angkor archive and routes its neighboring eras to the canonical page', () => {
    const html = readFileSync(resolve(root, 'public/subjects/angkor.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('a[href="./cambodia-history.html#eraNodeList"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')?.textContent).toContain('not yet been independently verified');
    expect(page.querySelector('link[href="./angkor-utilities.css?v=1"]')).not.toBeNull();
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(existsSync(resolve(root, 'public/subjects/angkor-utilities.css'))).toBe(true);
    const location = { href: '' };
    const settings = new Map<string, string>();
    const fakeWindow: any = { location, matchMedia: () => ({ matches: true }), scrollTo: () => {}, addEventListener: () => {} };
    const errors: unknown[] = [];
    const context: any = { window: fakeWindow, document: page, MouseEvent, performance: { now: () => 0 },
      localStorage: { setItem: (key: string, value: string) => settings.set(key, value) },
      requestAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {},
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) } };
    const runtime = [...page.querySelectorAll('script')].at(-1)?.textContent ?? '';
    runInNewContext(runtime, context);
    fakeWindow.onload();
    expect(errors).toEqual([]);
    expect(page.querySelector('#angkor-evidence-grid')?.children.length).toBeGreaterThan(0);
    expect(page.querySelector('#angkor-map .hotspot-btn')?.getAttribute('tabindex')).toBe('0');
    context.enterEarlyKingdoms(true);
    expect(location.href).toBe('./origins.html#early');
    context.enterOrigins(true);
    expect(location.href).toBe('./origins.html#origins');
    context.toggleTheme();
    expect(settings.get('cmc-theme')).toBe('light');
  });

});
