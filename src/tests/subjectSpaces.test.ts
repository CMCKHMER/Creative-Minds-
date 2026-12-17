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
    expect(page.querySelector('#subject-content')?.textContent).toContain('Explore the five eras');
    const eraNodes = [...page.querySelectorAll('.era-node-btn')];
    expect(eraNodes.map(node => node.getAttribute('data-era'))).toEqual(['ORIGINS', 'EARLY KINGDOMS', 'ANGKOR', 'MIDDLE PERIOD', 'MODERN CAMBODIA']);
    expect(eraNodes.map(node => node.getAttribute('href'))).toEqual(['origins', 'early', 'angkor', 'middle', 'modern'].map(era => `./khmer-time-archive.html#${era}`));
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
    const scripts = [...page.querySelectorAll('script:not([src])')];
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

  it('connects each era, supports history and theme, and initializes without WebGL', () => {
    const html = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('a[href="./cambodia-history.html#eraNodeList"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')?.textContent).toContain('not yet been independently verified');
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('link[href="./khmer-time-archive-utilities.css?v=1"]')).not.toBeNull();
    expect(existsSync(resolve(root, 'public/subjects/khmer-time-archive-utilities.css'))).toBe(true);
    expect(html).not.toContain('https://cdn.tailwindcss.com');
    const location = { hash: '#middle' };
    const listeners = new Map<string, () => void>();
    const settings = new Map<string, string>();
    const scrollTargets: string[] = [];
    for (const stage of ['early-funan', 'early-chenla']) {
      page.getElementById(stage)!.scrollIntoView = () => scrollTargets.push(stage);
    }
    const fakeWindow: any = { location, matchMedia: () => ({ matches: true }), scrollTo: () => {},
      requestAnimationFrame: (callback: () => void) => callback(), setTimeout: (callback: () => void) => callback(),
      addEventListener: (event: string, fn: () => void) => listeners.set(event, fn) };
    const errors: unknown[] = [];
    const context: any = { window: fakeWindow, document: page, MouseEvent, URLSearchParams, performance: { now: () => 0 },
      history: { pushState: (_: unknown, __: string, hash: string) => { location.hash = hash; } },
      localStorage: { setItem: (key: string, value: string) => settings.set(key, value) },
      requestAnimationFrame: () => {}, setTimeout: () => 0, clearTimeout: () => {},
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) } };
    const runtime = [...page.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    runInNewContext(runtime, context);
    fakeWindow.onload();
    expect(errors).toEqual([]);
    expect(page.querySelector('#chamber-middle')?.classList.contains('hidden')).toBe(false);
    for (const era of ['origins', 'early', 'angkor', 'middle', 'modern']) {
      context.switchChamber(era);
      expect(location.hash).toBe(`#${era}`);
      expect(page.querySelector(`#chamber-${era}`)?.classList.contains('hidden')).toBe(false);
      expect(page.querySelector(`#${era}-evidence-grid`)?.children.length).toBeGreaterThan(0);
    }
    context.openLearningEra('chenla');
    expect(location.hash).toBe('#early');
    expect(page.querySelector('#chamber-early')?.classList.contains('hidden')).toBe(false);
    expect(page.documentElement.dataset.era).toBe('chenla');
    expect(scrollTargets).toContain('early-chenla');
    location.hash = '#origins';
    listeners.get('popstate')?.();
    expect(page.querySelector('#chamber-origins')?.classList.contains('hidden')).toBe(false);
    expect(page.querySelector('.hotspot-btn')?.getAttribute('tabindex')).toBe('0');
    context.toggleTheme();
    expect(settings.get('cmc-theme')).toBe('light');
  });

  it('cross-links companion explorer modules with zero broken local assets', () => {
    const pages = [
      'public/subjects/cambodia-history.html',
      'public/subjects/khmer-time-archive.html',
      'public/subjects/origins-deep-time.html',
      'public/subjects/before-angkor.html',
      'public/subjects/sambor-prei-kuk.html',
      'public/subjects/oudong-royal-lab.html',
      'public/subjects/origins-data-lab.html',
      'public/subjects/preah-vihear-3d.html',
      'public/subjects/royal-palace-3d.html',
      'public/subjects/national-museum-3d.html',
      'public/subjects/angkor-wat-3d.html',
      'public/subjects/phnom-penh-3d.html',
      'public/subjects/cambodia-flag-3d.html',
      'public/subjects/cambodia-map-3d.html',
    ];
    for (const rel of pages) {
      const fullPath = resolve(root, rel);
      expect(existsSync(fullPath)).toBe(true);
      const html = readFileSync(fullPath, 'utf8');
      expect(html).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/);
      for (const match of html.matchAll(/(?:href|src)=["'](\.[^"'#?]+)(?:[?#][^"']*)?["']/g)) {
        expect(existsSync(resolve(fullPath, '..', match[1]))).toBe(true);
      }
    }

    const landing = new DOMParser().parseFromString(readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8'), 'text/html');
    expect(landing.querySelector('#exploreAngkorBtn')?.getAttribute('href')).toBe('./angkor-wat-3d.html');
    expect(landing.querySelector('#subject-content a[href="./origins-data-lab.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./angkor-wat-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./preah-vihear-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./royal-palace-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./national-museum-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./phnom-penh-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./cambodia-flag-3d.html"]')).not.toBeNull();
    expect(landing.querySelector('#subject-content a[href="./cambodia-map-3d.html"]')).not.toBeNull();

    const archive = new DOMParser().parseFromString(readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8'), 'text/html');
    expect(archive.querySelector('#chamber-origins a[href="./origins-data-lab.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-origins #origins-new-experience iframe[src="./origins-deep-time.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-origins #legacy-origins-hero.hidden')).not.toBeNull();
    expect(archive.querySelector('#chamber-early #early-new-experience iframe[src="./sambor-prei-kuk.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-early #early-new-experience a[href="./sambor-prei-kuk.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-early #legacy-early-hero.hidden')).not.toBeNull();
    expect(archive.querySelector('#chamber-early #early-chenla')).not.toBeNull();
    expect(archive.querySelector('#chamber-early #early-evidence-grid')).not.toBeNull();
    expect(archive.querySelector('#chamber-middle a[href="./phnom-penh-3d.html#chaktomuk-confluence"]')).not.toBeNull();

    const samborHtml = readFileSync(resolve(root, 'public/subjects/sambor-prei-kuk.html'), 'utf8');
    const sambor = new DOMParser().parseFromString(samborHtml, 'text/html');
    expect(sambor.querySelector('link[href="./sambor-prei-kuk.css"]')).not.toBeNull();
    expect(sambor.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(sambor.querySelector('#sambor-main #sambor-narrative')).not.toBeNull();
    expect(sambor.querySelector('#sambor-main #sambor-diorama #lab-viewport #webgl-canvas')).not.toBeNull();
    expect(sambor.querySelector('a[href="./khmer-time-archive.html#early"]')).not.toBeNull();
    const samborCss = readFileSync(resolve(root, 'public/subjects/sambor-prei-kuk.css'), 'utf8');
    expect(samborCss).toContain("url('../assets/fonts/inter-latin-400.woff2')");
    expect(existsSync(resolve(root, 'public/assets/fonts/inter-latin-400.woff2'))).toBe(true);
    expect(samborHtml).toContain('@media (orientation:landscape)');
    expect(samborHtml).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/);
    expect(archive.querySelector('#chamber-angkor a[href="./angkor-wat-3d.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-middle a[href="./phnom-penh-3d.html#chaktomuk-confluence"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-modern a[href="./phnom-penh-3d.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-modern a[href="./royal-palace-3d.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-modern a[href="./national-museum-3d.html"]')).not.toBeNull();
    expect(archive.querySelector('#chamber-modern a[href="./cambodia-flag-3d.html"]')).not.toBeNull();
    expect(archive.querySelector('nav.mobile-era-nav[aria-label="Mobile historical timeline navigation"]')).not.toBeNull();
    const archiveHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    expect(archiveHtml).toContain('.mobile-nav-btn, .spatial-chip-btn');
    expect(archiveHtml).toContain("themeButton.setAttribute('aria-pressed'");
    const landingHtml = readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8');
    expect(landingHtml).toContain('syncThemeControl();');
    expect(landingHtml).toContain("event.key !== 'cmc-theme'");
  });

  it('replaces the Oudong-era low-detail model with the supplied local 3D lab', () => {
    const archiveHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const archive = new DOMParser().parseFromString(archiveHtml, 'text/html');
    const oudong = archive.querySelector('#chamber-middle #middle-oudong')!;
    expect(oudong.querySelector('#oudong-new-experience iframe[src="./oudong-royal-lab.html"]')).not.toBeNull();
    expect(oudong.querySelector('#oudong-new-experience a[href="./oudong-royal-lab.html"]')).not.toBeNull();
    expect(oudong.querySelector('#middle-oudong-panel')).not.toBeNull();
    expect(oudong.textContent).toContain('What Historians Still Debate');
    expect(archiveHtml).not.toContain('oudong-3d-container');
    expect(archiveHtml).not.toContain('initOudongLab3D');

    const labPath = resolve(root, 'public/subjects/oudong-royal-lab.html');
    const labHtml = readFileSync(labPath, 'utf8');
    const lab = new DOMParser().parseFromString(labHtml, 'text/html');
    expect(lab.querySelector('link[href="./oudong-royal-lab.css"]')).not.toBeNull();
    expect(lab.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(lab.querySelector('#webgl-canvas')).not.toBeNull();
    expect(lab.querySelector('#nav-preset-chedi')).not.toBeNull();
    expect(lab.querySelector('#envelope-slider')).not.toBeNull();
    expect(lab.querySelector('a[href="./khmer-time-archive.html#middle-oudong"]')).not.toBeNull();
    expect(lab.querySelector('meta[property="og:url"]')?.getAttribute('content')).toMatch(/^https:\/\//);
    expect([...lab.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
      .every(asset => !/^https?:\/\//.test(asset.getAttribute('src') ?? asset.getAttribute('href') ?? ''))).toBe(true);
    expect(labHtml).not.toContain('cdn.tailwindcss.com');
    expect(labHtml).not.toContain('cdnjs.cloudflare.com');
    expect(labHtml).not.toContain('unpkg.com');
    const css = readFileSync(resolve(root, 'public/subjects/oudong-royal-lab.css'), 'utf8');
    expect(css).toContain('.px-4 {');
    expect(css).toContain('.rounded-2xl {');
    expect(css).toContain('@media (width >= 64rem)');
    expect(css).toContain('Cormorant Garamond');
    expect(existsSync(resolve(root, 'public/assets/fonts/cormorant-garamond-latin-600.woff2'))).toBe(true);
    expect(existsSync(resolve(root, 'public/assets/fonts/space-mono-latin-400.woff2'))).toBe(true);
  });

  it('initializes Origins Data Lab with 10 prehistoric sites, notice, and theme sync', () => {
    const html = readFileSync(resolve(root, 'public/subjects/origins-data-lab.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('link[href="./khmer-explorers-utilities.css?v=1"]')).not.toBeNull();
    expect(page.querySelector('script[src="../assets/vendor/chart-4.4.8.umd.js"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')).not.toBeNull();
    expect(html).toContain('Krek 52 / 62');
    expect(html).toContain('Phum Snay');
    expect(html).toContain('Prohear');
    const settings = new Map<string, string>();
    const listeners = new Map<string, () => void>();
    const fakeWindow = {
      location: { hash: '' },
      matchMedia: () => ({ matches: false }),
      addEventListener: (event: string, fn: () => void) => listeners.set(event, fn),
      scrollTo: () => {},
    };
    const errors: unknown[] = [];
    const runtime = [...page.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    runInNewContext(runtime, {
      window: fakeWindow,
      document: page,
      localStorage: {
        getItem: (key: string) => settings.get(key) ?? null,
        setItem: (key: string, value: string) => settings.set(key, value),
      },
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) },
    });
    page.dispatchEvent(new Event('DOMContentLoaded'));
    listeners.get('load')?.();
    expect(errors).toEqual([]);
    expect(page.querySelectorAll('#sitesCardGrid .site-card-btn')).toHaveLength(10);
    page.querySelector<HTMLButtonElement>('#themeToggleBtn')?.click();
    expect(settings.get('cmc-theme')).toBeDefined();
  });

  it('initializes Angkor Wat 3D heritage reconstruction cleanly without WebGL', () => {
    const html = readFileSync(resolve(root, 'public/subjects/angkor-wat-3d.html'), 'utf8');
    const engine = readFileSync(resolve(root, 'public/subjects/angkor-wat-3d-engine.js'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('link[href="./khmer-explorers-utilities.css?v=1"]')).not.toBeNull();
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('script[src="./angkor-wat-3d-engine.js?v=1"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')).not.toBeNull();
    expect(page.querySelector('#whyAngkorMattersBtn')).not.toBeNull();
    expect(page.querySelector('#angkorLodReadout')).not.toBeNull();
    expect([...page.querySelectorAll('[data-scale]')].map(el => el.getAttribute('data-scale'))).toEqual([
      'distant',
      'architectural',
      'detail',
    ]);

    const settings = new Map<string, string>();
    const fakeWindow: {
      location: { hash: string };
      history: { replaceState: () => void };
      matchMedia: () => { matches: boolean };
      addEventListener: () => void;
      innerWidth: number;
      innerHeight: number;
      devicePixelRatio: number;
      ANGKOR_ARCHIVE_DATA?: {
        hotspots: unknown[];
        reliefs: unknown[];
        carvings: unknown[];
        heritageMarkers: { num: string }[];
      };
    } = {
      location: { hash: '' },
      history: { replaceState: () => {} },
      matchMedia: () => ({ matches: false }),
      addEventListener: () => {},
      innerWidth: 1280,
      innerHeight: 720,
      devicePixelRatio: 1,
    };
    const errors: unknown[] = [];
    runInNewContext(engine, {
      window: fakeWindow,
      document: page,
      localStorage: {
        getItem: (key: string) => settings.get(key) ?? null,
        setItem: (key: string, value: string) => settings.set(key, value),
      },
      requestAnimationFrame: () => 0,
      setTimeout: () => 0,
      clearTimeout: () => {},
      performance: { now: () => 0 },
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) },
    });
    expect(errors).toEqual([]);
    const data = fakeWindow.ANGKOR_ARCHIVE_DATA!;
    expect(data.hotspots).toHaveLength(6);
    expect(data.reliefs).toHaveLength(5);
    expect(data.carvings).toHaveLength(4);
    expect(data.heritageMarkers).toHaveLength(8);
    expect(data.heritageMarkers.map((m: { num: string }) => m.num)).toEqual([
      '01', '02', '03', '04', '05', '06', '07', '08',
    ]);
    expect(page.querySelector('#angkorFallbackPanel')?.classList.contains('hidden')).toBe(false);
    expect(page.querySelectorAll('#fallbackHotspotButtons button').length).toBeGreaterThanOrEqual(6);
    page.querySelector<HTMLButtonElement>('#angkorThemeToggleBtn')?.click();
    expect(settings.get('cmc-theme')).toBeDefined();
  });

  it('initializes Phnom Penh 3D explorer cleanly without WebGL and uses RIVERFRONT & CIVIC', () => {
    const html = readFileSync(resolve(root, 'public/subjects/phnom-penh-3d.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('link[href="./khmer-explorers-utilities.css?v=1"]')).not.toBeNull();
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('[aria-label="Content review notice"]')).not.toBeNull();
    expect(html).toContain('RIVERFRONT & CIVIC');
    expect(page.querySelector('#ppTimeLayerSlider')).not.toBeNull();
    expect(page.querySelector('#ppSearchInput')).not.toBeNull();
    const settings = new Map<string, string>();
    const fakeWindow = {
      location: { hash: '' },
      history: { replaceState: () => {} },
      matchMedia: () => ({ matches: false }),
      addEventListener: () => {},
      innerWidth: 1280,
      innerHeight: 720,
      devicePixelRatio: 1,
    };
    const errors: unknown[] = [];
    const runtime = [...page.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    runInNewContext(runtime, {
      window: fakeWindow,
      document: page,
      localStorage: {
        getItem: (key: string) => settings.get(key) ?? null,
        setItem: (key: string, value: string) => settings.set(key, value),
      },
      requestAnimationFrame: () => 0,
      setTimeout: () => 0,
      clearTimeout: () => {},
      performance: { now: () => 0 },
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) },
    });
    page.dispatchEvent(new Event('DOMContentLoaded'));
    expect(errors).toEqual([]);
    expect(page.querySelectorAll('#ppFallbackBtns button')).toHaveLength(7);
    page.querySelector<HTMLButtonElement>('#ppLightingModeBtn')?.click();
    expect(settings.get('cmc-theme')).toBeDefined();
  });

  it('adds Khmer History Archive to the holographic sphere with floating Cambodian flag and bold red-white-blue text', () => {
    const sphere = readFileSync(resolve(root, 'public/hologram-navigation.html'), 'utf8');
    const directory = readFileSync(resolve(root, 'src/components/SectionDirectory.tsx'), 'utf8');
    const app = readFileSync(resolve(root, 'src/App.tsx'), 'utf8');
    expect(sphere).toContain("id: 'khmer', name: 'Khmer History Archive', route: 'khmer-history'");
    expect(sphere).toContain("new URL('subjects/cambodia-history.html', window.location.href).href");
    expect(sphere).toContain("new URL('subjects/khmer-time-archive.html', window.location.href).href");
    expect(sphere).toContain("new URL('subjects/origins-data-lab.html', window.location.href).href");
    expect(sphere).toContain("new URL('subjects/angkor-wat-3d.html', window.location.href).href");
    expect(sphere).toContain("new URL('subjects/phnom-penh-3d.html', window.location.href).href");
    expect(sphere).toContain("new URL('subjects/cambodia-flag-3d.html', window.location.href).href");
    // Authentic Cambodian flag bands (#032EA1 blue, #E00025 red, #FFFFFF Angkor Wat silhouette) + float motion & reduced-motion stop
    expect(sphere).toContain('fill="#032EA1"');
    expect(sphere).toContain('fill="#E00025"');
    expect(sphere).toContain('fill="#FFFFFF"');
    expect(sphere).toContain('@keyframes khmerFlagFloat');
    expect(sphere).toContain('.khmer-flag-float{animation:none}');
    // Bold red, white, and blue label spans
    expect(sphere).toContain('<span class="kh-red">Khmer</span><span class="kh-white">History</span><span class="kh-blue">Archive</span>');
    expect(sphere).toMatch(/\.kh-red\{[^}]*color:#ff2b4a;font-weight:900/);
    expect(sphere).toMatch(/\.kh-white\{[^}]*color:#fff;font-weight:900/);
    expect(sphere).toMatch(/\.kh-blue\{[^}]*color:#4d94ff;font-weight:900/);
    // Allowlisted subject hand-off through host bridge
    expect(sphere).toContain("type: 'cmc-holo-open-subject'");
    expect(directory).toContain("if (message.type === 'cmc-holo-open-subject')");
    expect(directory).toContain('Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, message.route)');
    expect(app).toContain('Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)');
  });

  it('serves the Cambodia 3D Flag Showcase with local Three.js, brand spelling, controls, and non-WebGL fallback', () => {
    const html = readFileSync(resolve(root, 'public/subjects/cambodia-flag-3d.html'), 'utf8');
    const page = new DOMParser().parseFromString(html, 'text/html');
    expect(page.querySelector('script[src="../assets/js/cmc-auth-gate.js"]')).not.toBeNull();
    expect(page.querySelector('script[src="../assets/vendor/three-r128.min.js"]')).not.toBeNull();
    expect(page.querySelector('main#flagStage')).not.toBeNull();
    expect(page.querySelector('#backToArchiveBtn')?.getAttribute('href')).toBe('./cambodia-history.html');
    expect(page.querySelector('#infoBtn')).not.toBeNull();
    expect(page.querySelector('#replayBtn')).not.toBeNull();
    expect(page.querySelector('#pauseBtn')).not.toBeNull();
    expect(page.querySelector('#skipRevealBtn')).not.toBeNull();
    expect(page.querySelector('#fullscreenBtn')).not.toBeNull();
    expect(page.querySelector('meta[name="viewport"]')?.getAttribute('content')).not.toContain('user-scalable=no');
    expect(html).toContain("drawCurvedText('CREATIVE MINDS'");
    expect(html).not.toContain('CREATED MINDS');
    expect(html).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com/);
    const runtime = [...page.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    const errors: unknown[] = [];
    const keyListeners: Array<(e: { key: string; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean }) => void> = [];
    const fakeWindow = {
      innerWidth: 1280,
      innerHeight: 720,
      devicePixelRatio: 1,
      matchMedia: () => ({ matches: false }),
      addEventListener: (ev: string, fn: (e: { key: string }) => void) => { if (ev === 'keydown') keyListeners.push(fn); },
    };
    runInNewContext(runtime, {
      window: fakeWindow,
      document: page,
      performance: { now: () => 0 },
      requestAnimationFrame: () => 1,
      console: { warn: () => {}, error: (...args: unknown[]) => errors.push(args) },
    });
    page.dispatchEvent(new Event('DOMContentLoaded'));
    expect(errors).toEqual([]);
    expect(page.querySelector('#flagFallback')?.classList.contains('is-visible')).toBe(true);
    // Opt-in National Symbol drawer toggles open and closes with Escape
    page.querySelector<HTMLButtonElement>('#infoBtn')?.click();
    expect(page.querySelector('#flagInfoDrawer')?.classList.contains('is-open')).toBe(true);
    // Opening camera & lighting preset drawer closes info drawer and supports preset/mood pills + Escape
    page.querySelector<HTMLButtonElement>('#presetBtn')?.click();
    expect(page.querySelector('#flagPresetDrawer')?.classList.contains('is-open')).toBe(true);
    expect(page.querySelector('#flagInfoDrawer')?.classList.contains('is-open')).toBe(false);
    page.querySelector<HTMLButtonElement>('[data-flag-cam="emblem"]')?.click();
    expect(page.querySelector('[data-flag-cam="emblem"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(page.querySelector('[data-flag-cam="auto"]')?.getAttribute('aria-pressed')).toBe('false');
    page.querySelector<HTMLButtonElement>('[data-flag-mood="dawn"]')?.click();
    expect(page.querySelector('[data-flag-mood="dawn"]')?.getAttribute('aria-pressed')).toBe('true');
    keyListeners.forEach(fn => fn({ key: 'Escape' }));
    expect(page.querySelector('#flagPresetDrawer')?.classList.contains('is-open')).toBe(false);
    expect(page.querySelector('#flagInfoDrawer')?.classList.contains('is-open')).toBe(false);
  });

  it('provides interactive Sun-Cycle controls, camera presets, and keyboard shortcuts on Angkor Wat 3D and Phnom Penh 3D', () => {
    // Angkor Wat 3D solar cycle + 6 camera presets work cleanly even in 2D fallback mode
    const angkorHtml = readFileSync(resolve(root, 'public/subjects/angkor-wat-3d.html'), 'utf8');
    const angkorJs = readFileSync(resolve(root, 'public/subjects/angkor-wat-3d-engine.js'), 'utf8');
    const angkorDoc = new DOMParser().parseFromString(angkorHtml, 'text/html');
    const angkorErrors: unknown[] = [];
    runInNewContext(angkorJs, {
      window: {
        innerWidth: 1280,
        location: { hash: '' },
        matchMedia: () => ({ matches: false }),
        addEventListener: () => {},
      },
      document: angkorDoc,
      localStorage: { getItem: () => null, setItem: () => {} },
      setTimeout: () => 0,
      clearTimeout: () => {},
      console: { warn: () => {}, error: (...args: unknown[]) => angkorErrors.push(args) },
    });
    expect(angkorErrors).toEqual([]);
    expect(angkorDoc.querySelectorAll('.angkor-sun-btn').length).toBe(4);
    expect(angkorDoc.querySelectorAll('.angkor-preset-btn').length).toBe(6);
    angkorDoc.querySelector<HTMLButtonElement>('[data-sun-preset="dawn"]')?.click();
    expect(angkorDoc.querySelector('#angkorSunReadout')?.textContent).toContain('06:12');
    expect(angkorDoc.querySelector('#angkorSunReadout')?.textContent).toContain('DAWN EQUINOX');
    expect(angkorDoc.querySelector('[data-sun-preset="dawn"]')?.getAttribute('aria-pressed')).toBe('true');
    const angkorSlider = angkorDoc.querySelector<HTMLInputElement>('#angkorSunSlider');
    expect(angkorSlider).not.toBeNull();
    if (angkorSlider) {
      angkorSlider.value = '12';
      angkorSlider.dispatchEvent(new Event('input'));
    }
    expect(angkorDoc.querySelector('#angkorSunReadout')?.textContent).toContain('12:00');
    expect(angkorDoc.querySelector('[data-sun-preset="midday"]')?.getAttribute('aria-pressed')).toBe('true');
    angkorDoc.querySelector<HTMLButtonElement>('[data-angkor-preset="equinox"]')?.click();
    expect(angkorDoc.querySelector('[data-angkor-preset="equinox"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(angkorDoc.querySelector('#angkorSunCycleBtn')?.getAttribute('aria-pressed')).toBe('false');
    angkorDoc.querySelector<HTMLButtonElement>('#angkorSunCycleBtn')?.click();
    expect(angkorDoc.querySelector('#angkorSunCycleBtn')?.getAttribute('aria-pressed')).toBe('true');
    expect(angkorJs).toContain("event.key === 'ArrowRight' && tourActive");
    expect(angkorJs).toContain("event.key === 'ArrowLeft' && tourActive");

    // Phnom Penh 3D Mekong sun-cycle + 5 camera presets work cleanly even without WebGL
    const ppHtml = readFileSync(resolve(root, 'public/subjects/phnom-penh-3d.html'), 'utf8');
    const ppDoc = new DOMParser().parseFromString(ppHtml, 'text/html');
    const ppRuntime = [...ppDoc.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    const ppErrors: unknown[] = [];
    runInNewContext(ppRuntime, {
      window: {
        innerWidth: 1280,
        location: { hash: '' },
        matchMedia: () => ({ matches: false }),
        addEventListener: () => {},
      },
      document: ppDoc,
      localStorage: { getItem: () => null, setItem: () => {} },
      setTimeout: () => 0,
      clearTimeout: () => {},
      console: { warn: () => {}, error: (...args: unknown[]) => ppErrors.push(args) },
    });
    expect(ppErrors).toEqual([]);
    expect(ppDoc.querySelectorAll('.pp-sun-btn').length).toBe(4);
    expect(ppDoc.querySelectorAll('.pp-preset-btn').length).toBe(6);
    ppDoc.querySelector<HTMLButtonElement>('[data-pp-sun="golden"]')?.click();
    expect(ppDoc.querySelector('#ppSunReadout')?.textContent).toContain('17:21');
    expect(ppDoc.querySelector('#ppSunReadout')?.textContent).toContain('GOLDEN HOUR');
    ppDoc.querySelector<HTMLButtonElement>('[data-pp-preset="confluence"]')?.click();
    expect(ppDoc.querySelector('[data-pp-preset="confluence"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(ppHtml).toContain("event.key === 'ArrowRight' && tourOpen");
    expect(ppHtml).toContain("event.key === 'ArrowLeft' && tourOpen");
  });

  it('keeps Khmer archive utility CSS, dark defaults, lazy WebGL lifecycle, hidden-tab pause, and keyboard a11y intact', () => {
    const hubCss = readFileSync(resolve(root, 'public/subjects/khmer-archive-utilities.css'), 'utf8');
    for (const token of ['.sm\\:inline', '.md\\:flex-row', '.md\\:items-center', '.sm\\:items-center', '.gap-6', '.shrink-0', '.border-current\\/10']) {
      expect(hubCss, token).toContain(token);
    }

    // Unified dark default across all 5 themed Khmer pages when cmc-theme is unset
    for (const rel of [
      'public/subjects/cambodia-history.html',
      'public/subjects/khmer-time-archive.html',
      'public/subjects/origins-data-lab.html',
      'public/subjects/angkor-wat-3d.html',
      'public/subjects/phnom-penh-3d.html',
    ]) {
      const src = readFileSync(resolve(root, rel), 'utf8');
      expect(src, rel).toContain("savedTheme === 'light' ? 'light' : 'dark'".replace('savedTheme', rel.includes('cambodia-history') || rel.includes('khmer-time-archive') ? "localStorage.getItem('cmc-theme')" : 'savedTheme'));
    }

    // Complete 7-page cross-navigation + direct home link on every page
    const allSeven = [
      'cambodia-history.html',
      'khmer-time-archive.html',
      'origins-data-lab.html',
      'angkor-wat-3d.html',
      'phnom-penh-3d.html',
      'cambodia-flag-3d.html',
      'cambodia-map-3d.html',
    ];
    for (const file of allSeven) {
      const src = readFileSync(resolve(root, 'public/subjects', file), 'utf8');
      expect(src, `${file} home link`).toContain('href="../"');
      for (const peer of allSeven) {
        if (peer !== file) expect(src, `${file} -> ${peer}`).toContain(peer);
      }
    }

    // Background tab pause + webglcontextlost across all 3D scripts
    for (const rel of [
      'public/subjects/cambodia-history.html',
      'public/subjects/khmer-time-archive.html',
      'public/subjects/angkor-wat-3d-engine.js',
      'public/subjects/phnom-penh-3d.html',
      'public/subjects/cambodia-flag-3d.html',
      'public/subjects/cambodia-spatial-map.js',
    ]) {
      const src = readFileSync(resolve(root, rel), 'utf8');
      expect(src, `${rel} document.hidden`).toContain('if (document.hidden) return');
      expect(src, `${rel} webglcontextlost`).toContain('webglcontextlost');
    }

    // khmer-time-archive lazy-inits chamber WebGL (never spins empty rAF without THREE) and wires keyboard vocab terms
    const ktaHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const ktaDoc = new DOMParser().parseFromString(ktaHtml, 'text/html');
    let rafCalls = 0;
    const ktaRuntime = [...ktaDoc.querySelectorAll('script:not([src])')].at(-1)?.textContent ?? '';
    const ktaWin = {
      location: { hash: '#modern' },
      matchMedia: () => ({ matches: false }),
      scrollTo: () => {},
      addEventListener: () => {},
      onload: () => {},
    };
    runInNewContext(ktaRuntime, {
      window: ktaWin,
      document: ktaDoc,
      MouseEvent,
      URLSearchParams,
      performance: { now: () => 0 },
      history: { pushState: () => {} },
      localStorage: { setItem: () => {} },
      requestAnimationFrame: () => { rafCalls++; return rafCalls; },
      setTimeout: () => 0,
      clearTimeout: () => {},
      console: { warn: () => {}, error: () => {} },
    });
    ktaWin.onload();
    expect(rafCalls).toBe(0);
    const vocabTerms = [...ktaDoc.querySelectorAll('.vocab-term')];
    expect(vocabTerms.length).toBeGreaterThanOrEqual(18);
    expect(vocabTerms.every(el => el.getAttribute('role') === 'button')).toBe(true);
    expect(ktaDoc.querySelector('#chamber-modern')?.getAttribute('aria-hidden')).toBe('false');
    expect(ktaDoc.querySelector('#chamber-origins')?.getAttribute('aria-hidden')).toBe('true');

    // phnom-penh-3d shows an honest empty search state
    const ppHtml = readFileSync(resolve(root, 'public/subjects/phnom-penh-3d.html'), 'utf8');
    expect(ppHtml).toContain('No landmarks matched.');
  });

  it('replaces all 5 flat SVG maps with the offline 3D Cambodia Spatial Archive and wires Origins Lab + standalone 3D map', () => {
    const geoSrc = readFileSync(resolve(root, 'public/assets/data/cambodia-geo-pack.js'), 'utf8');
    const engineSrc = readFileSync(resolve(root, 'public/subjects/cambodia-spatial-map.js'), 'utf8');
    const mapHtml = readFileSync(resolve(root, 'public/subjects/cambodia-map-3d.html'), 'utf8');
    const ktaHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const originsHtml = readFileSync(resolve(root, 'public/subjects/origins-data-lab.html'), 'utf8');

    expect(engineSrc).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/);
    expect(mapHtml).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com/);
    expect(mapHtml).toContain("savedTheme === 'light' ? 'light' : 'dark'");
    expect(mapHtml).toContain('No archive locations matched.');

    const ktaDoc = new DOMParser().parseFromString(ktaHtml, 'text/html');
    for (const era of ['origins', 'early', 'angkor', 'middle', 'modern']) {
      const section = ktaDoc.getElementById(`${era}-map`);
      expect(section, `#${era}-map`).not.toBeNull();
      expect(section?.querySelector('svg'), `#${era}-map replaces static SVG`).toBeNull();
      expect(section?.querySelector(`#${era}-3d-map`), `#${era}-3d-map stage`).not.toBeNull();
      expect(section?.querySelectorAll(`[data-era-date="${era}"]`).length).toBeGreaterThanOrEqual(4);
      expect(section?.querySelector(`a[href="./cambodia-map-3d.html?era=${era}"]`)).not.toBeNull();
    }

    const originsDoc = new DOMParser().parseFromString(originsHtml, 'text/html');
    expect(originsDoc.querySelector('#section-atlas #originsAtlas3DMap')).not.toBeNull();

    // Runtime check: Natural Earth geo pack + spatial map engine render 2D SVG fallback cleanly without WebGL
    const sandboxWin: Record<string, unknown> = {
      document,
      matchMedia: () => ({ matches: false }),
      addEventListener: () => {},
      removeEventListener: () => {},
      devicePixelRatio: 1,
      console,
    };
    sandboxWin.window = sandboxWin;
    runInNewContext(geoSrc, sandboxWin);
    runInNewContext(engineSrc, sandboxWin);

    const geo = sandboxWin.CMC_CAMBODIA_GEO as { country: number[][][]; tonleSap: number[][]; rivers: { pts: number[][] }[]; provinces: number[][][] };
    expect(geo.country.length).toBeGreaterThanOrEqual(3);
    expect(geo.tonleSap.length).toBeGreaterThanOrEqual(30);
    expect(geo.rivers.length).toBeGreaterThanOrEqual(15);
    expect(geo.provinces.length).toBeGreaterThanOrEqual(100);

    const spatial = sandboxWin.CambodiaSpatialMap as {
      SITES: { id: string; originsId?: string; startYear: number; endYear: number }[];
      STANDALONE_DATE_STOPS: { year: number | null; era: string }[];
      siteActiveAtYear: (s: { startYear: number; endYear: number }, y: number | null) => boolean;
      create: (el: HTMLElement, opts: Record<string, unknown>) => {
        isWebGL: boolean;
        setYear: (y: number | null) => void;
        setLayer: (k: string, v: boolean) => void;
        setExternalFilter: (ids: string[] | Set<string> | null) => void;
        selectSite: (id: string, silent?: boolean) => { id: string } | null;
        getSites: () => { id: string }[];
        dispose: () => void;
      };
    };
    expect(spatial.SITES.length).toBeGreaterThanOrEqual(30);
    expect(spatial.STANDALONE_DATE_STOPS.length).toBeGreaterThanOrEqual(18);

    // Every true historical site key in khmer-time-archive + origins-data-lab exists
    const ids = new Set(spatial.SITES.map(s => s.id));
    for (const key of ['laangSpean', 'phumSnay', 'samrongSen', 'krek', 'prohear', 'angkorBorei', 'ocEo', 'samborPreiKuk', 'watPhu', 'kulen', 'banteaySrei', 'angkorThom', 'angkorWat', 'westBaray', 'roluos', 'angkorLiving', 'lovek', 'oudong', 'chaktomuk', 'sreiSanthor', 'kampot', 'phnomPenh', 'siemReap', 'preahVihear', 'kohKer', 'battambang', 'sihanoukville']) {
      expect(ids.has(key), `missing site ${key}`).toBe(true);
    }
    const originsIds = new Set(spatial.SITES.map(s => s.originsId).filter(Boolean));
    for (const oid of ['laang-spean', 'mekong-terraces', 'samrong-sen', 'memot-earthworks', 'krek-52-62', 'koh-ta-meas', 'mlu-prei', 'lovea-prei-khmeng', 'phum-snay', 'prohear']) {
      expect(originsIds.has(oid), `missing originsId ${oid}`).toBe(true);
    }

    // Mount non-WebGL SVG fallback in JSDOM, filter by true date, toggle layers, filter externally, and dispose
    const host = document.createElement('div');
    document.body.appendChild(host);
    let pickedId = '';
    const inst = spatial.create(host, {
      era: 'angkor',
      onSelect: (s: { id: string }) => { pickedId = s.id; },
    });
    expect(inst.isWebGL).toBe(false);
    expect(host.querySelector('svg')).not.toBeNull();
    inst.setYear(802);
    inst.setLayer('provinces', true);
    inst.setExternalFilter(['kulen', 'angkorWat']);
    inst.selectSite('angkorWat', false);
    expect(pickedId).toBe('angkorWat');
    inst.dispose();
    expect(host.children.length).toBe(0);
    host.remove();
  });

  it('reuses the canonical Angkor Wat 3D model across pages without changing container sizes or adding a hero map card', () => {
    const engineSrc = readFileSync(resolve(root, 'public/subjects/angkor-wat-3d-engine.js'), 'utf8');
    expect(engineSrc).toContain('function createAngkorWatMonumentModel(');
    expect(engineSrc).toContain('global.createAngkorWatMonumentModel = createAngkorWatMonumentModel;');

    const hubHtml = readFileSync(resolve(root, 'public/subjects/cambodia-history.html'), 'utf8');
    const hubDoc = new DOMParser().parseFromString(hubHtml, 'text/html');
    expect(hubDoc.querySelector('script[src="./angkor-wat-3d-engine.js?v=1"]')).not.toBeNull();
    expect(hubHtml).toContain('createAngkorWatMonumentModel(');
    expect(hubHtml).not.toContain('buildLotusPrasat');
    // Hub collection contains four core cards plus five standalone heritage experiences.
    expect(hubDoc.querySelectorAll('#subject-content article').length).toBe(9);
    expect(hubDoc.querySelector('#subject-content a[href="./preah-vihear-3d.html"]')).not.toBeNull();
    expect(hubDoc.querySelector('#subject-content a[href="./royal-palace-3d.html"]')).not.toBeNull();
    expect(hubDoc.querySelector('#subject-content a[href="./national-museum-3d.html"]')).not.toBeNull();
    expect(hubDoc.querySelector('#subject-content a[href="./phnom-penh-3d.html#royal-palace"]')).not.toBeNull();
    expect(hubDoc.querySelector('#subject-content a[href="./wat-phnom-3d.html"]')).not.toBeNull();
    expect(hubDoc.querySelector('#subject-content a[href="./independence-monument-3d.html"]')).not.toBeNull();
    expect(hubDoc.querySelector('a[href="./cambodia-map-3d.html"]')).not.toBeNull();

    const archiveHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const archiveDoc = new DOMParser().parseFromString(archiveHtml, 'text/html');
    expect(archiveDoc.querySelector('script[src="./angkor-wat-3d-engine.js?v=1"]')).not.toBeNull();
    expect(archiveHtml.match(/window\.createAngkorWatMonumentModel\(/g)?.length).toBe(2);
    expect(archiveDoc.querySelector('#angkor-3d-container')?.className).toContain('h-[300px] sm:h-[360px]');
    expect(archiveDoc.querySelector('#angkor-lab-3d-container')?.className).toContain('h-[280px] sm:h-[320px]');
    // Inline script remains last so non-WebGL script extraction stays intact
    expect(hubDoc.querySelectorAll('script').length).toBeGreaterThan(2);
    expect(archiveDoc.querySelectorAll('script').length).toBeGreaterThan(2);
  });

});
