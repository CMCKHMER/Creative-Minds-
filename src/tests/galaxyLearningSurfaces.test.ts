// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import postcss from 'postcss';
import { describe, expect, it } from 'vitest';
import { SITE_PAGES, TEACHER_COMMAND_CENTER_ROUTE } from '../lib/sitePages';

const read = (path: string) => readFileSync(path, 'utf8');
const worldScript = read('public/assets/js/cmc-galaxy-worlds.js');
const deck = read('public/teacher-command-center.html');

function deckFixture() {
  const page = new DOMParser().parseFromString(deck, 'text/html');
  const address = new URL('https://example.com/Creative-Minds-/teacher-command-center.html');
  const base = page.createElement('base');
  base.href = address.href;
  page.head.prepend(base);
  const context = { window: { location: address, addEventListener() {} }, document: page, localStorage, URL };
  runInNewContext(worldScript, context);
  const rewrite = [...page.scripts].find((script) => script.textContent.includes("a[data-route]"));
  runInNewContext(rewrite?.textContent ?? '', context);
  return page;
}

describe('discoverable galaxy worlds stay connected to real destinations', () => {
  it('has eight sectors, two role gateways and an expedition gateway', () => {
    const routes = [...worldScript.matchAll(/route: '([^']+)'/g)].map((match) => match[1]);
    expect(new Set(routes).size).toBe(12);
    expect(worldScript).toContain("route: 'event-horizon'");
    const known = new Set([...SITE_PAGES.map((page) => page.id), TEACHER_COMMAND_CENTER_ROUTE]);
    expect(routes.every((route) => known.has(route))).toBe(true);
    expect(worldScript.match(/sector: true/g)).toHaveLength(8);
    expect(worldScript.match(/gate: '(teacher|member)'/g)).toHaveLength(2);
  });

  it('resolves deck buttons and galaxy links beneath the deployment subpath', () => {
    const page = deckFixture();
    for (const link of page.querySelectorAll<HTMLAnchorElement>('a[data-route]')) {
      expect(link.href).toBe(`https://example.com/Creative-Minds-/#${link.dataset.route}`);
    }
    const map = page.querySelectorAll<HTMLAnchorElement>('#tcc-galaxy-links a');
    expect(map).toHaveLength(7);
    for (const link of map) expect(link.href).toBe(`https://example.com/Creative-Minds-/#${link.dataset.world}`);
    expect(page.querySelectorAll('#tcc-galaxy-links [data-locked=true]')).toHaveLength(2);
  });
});

describe('learning materials isolate readable ink from scenery', () => {
  it('mounts both copies of the assignment as real paper above the app', () => {
    const preview = read('src/components/AssignmentPreview.tsx');
    expect(preview.match(/className="assignment-paper/g)).toHaveLength(2);
    expect(preview).toContain('return createPortal(');
    expect(preview).toContain('document.body,');
    expect(read('src/learning-surfaces.css')).toMatch(/\.cmc-assignment-dialog \.assignment-paper \{ background: #fff; color: #172438;/);
  });

  it('sets opaque matching learning surfaces in both themes', () => {
    const css = postcss.parse(read('src/learning-surfaces.css'));
    const surfaceVariables: string[] = [];
    css.walkDecls(/^--cmc-learning-(desk|tile)$/, ({ value }) => { surfaceVariables.push(value); });
    expect(surfaceVariables).toHaveLength(4);
    for (const value of surfaceVariables) expect(value).toMatch(/^var\(--nexus-surface(?:-raised)?, #[a-f\d]{6}\)$/i);
    const foundation = postcss.parse(read('public/assets/css/cmc-system.css'));
    const opaque: string[] = [];
    foundation.walkDecls(/^--nexus-surface(?:-raised)?$/, ({ value }) => opaque.push(value));
    expect(opaque).toHaveLength(4);
    for (const value of opaque) expect(value).toMatch(/^#[a-f\d]{6}$/i);
    expect(read('src/App.tsx')).toContain('LEARNING_SURFACE_ROUTES.has(route)');
    expect(read('src/App.tsx')).toContain('LEARNING_SURFACE_ROUTES.has(page.id)');
  });
});

interface EchoSite {
  id: string;
  coordinates: string;
  ring: Ring;
  kind: string;
  recording: string;
  clue: string;
  destination?: string;
}

interface Survey {
  refresh: () => void;
  nextSignal: () => string | undefined;
  signalState: (id: string) => string | null;
  advanceSignal: (id: string) => boolean;
  revealed: (id: string) => boolean;
  found: (id: string) => boolean;
  detectable: (id: string) => boolean;
  nextEcho: () => EchoSite | undefined;
  decoded: (id: string) => boolean;
  decode: (id: string) => boolean;
  scan: (id: string) => boolean;
  recover: (id: string) => boolean;
}

type Ring = 'inner' | 'mid' | 'outer';
type MapPoint = { x: number; y: number };

function surveyFixture() {
  const context = {
    window: {} as { CMCGalaxy: {
      makeSurvey: (storage: Pick<Storage, 'getItem' | 'setItem'>) => Survey;
      surveyKey: string;
      echoSites: EchoSite[];
      artifacts: { id: string; world: string; destination: string; form: string }[];
      collectibles: { id: string; name: string; ring: Ring; bearing: number; after?: string; destination?: string; action?: string }[];
      worlds: { route: string; ring?: Ring; gate?: string; sector?: boolean; signature?: string; color: string; depth: number; size: number; bearing: number; portal?: number }[];
      rings: Record<Ring, { reach: number; flight: number }>;
      orbitPoint: (frame: MapPoint & { rx: number; ry: number }, ring: Ring, degrees: number) => MapPoint;
      routePath: (start: MapPoint, end: MapPoint) => string;
    } },
    document,
  };
  runInNewContext(worldScript, context);
  return context.window.CMCGalaxy;
}

function resolveSignal(survey: Survey, id: string) {
  expect(survey.signalState(id)).toBe('DETECTED');
  for (const stage of ['ANALYZING', 'PARTIALLY_DECODED', 'COORDINATES_FOUND']) {
    expect(survey.advanceSignal(id)).toBe(true);
    expect(survey.signalState(id)).toBe(stage);
  }
  expect(survey.advanceSignal(id)).toBe(false);
}

describe('galaxy survey', () => {
  it('charts signals one at a time, before revealing the lesson artifact', () => {
    const { makeSurvey, surveyKey } = surveyFixture();
    localStorage.removeItem(surveyKey);
    const survey = makeSurvey(localStorage);
    expect(survey.revealed('brain-lounge')).toBe(true);
    expect(survey.revealed('gep-isec')).toBe(false);
    expect(survey.nextSignal()).toBe('gep-isec');
    expect(survey.scan('library')).toBe(false);
    expect(survey.recover('lesson-crystal')).toBe(false);
    resolveSignal(survey, 'gep-isec');
    expect(survey.scan('gep-isec')).toBe(true);
    expect(survey.scan('gep-isec')).toBe(false);
    expect(survey.recover('lesson-crystal')).toBe(true);
    expect(survey.recover('lesson-crystal')).toBe(false);
    const restored = makeSurvey(localStorage);
    expect(restored.revealed('gep-isec')).toBe(true);
    expect(restored.found('lesson-crystal')).toBe(true);
    expect(restored.nextSignal()).toBe('library');
  });

  it('keeps intermediate state, rejects skipped and out-of-order signals, and migrates charted sectors', () => {
    const { makeSurvey } = surveyFixture();
    let value = '';
    const storage = { getItem: () => value || null, setItem: (_: string, data: string) => { value = data; } };
    const a = makeSurvey(storage);
    expect(a.signalState('library')).toBe('UNDETECTED');
    expect(a.signalState('invalid')).toBeNull();
    expect(a.advanceSignal('library')).toBe(false);
    expect(a.scan('gep-isec')).toBe(false);
    expect(a.advanceSignal('gep-isec')).toBe(true);
    const b = makeSurvey(storage);
    expect(b.signalState('gep-isec')).toBe('ANALYZING');
    expect(b.advanceSignal('gep-isec')).toBe(true);
    a.refresh(); expect(a.signalState('gep-isec')).toBe('PARTIALLY_DECODED');
    expect(a.advanceSignal('gep-isec')).toBe(true);
    expect(a.scan('gep-isec')).toBe(true);
    b.refresh(); expect(b.signalState('gep-isec')).toBe('WORLD_DISCOVERED');
    expect(b.signalState('library')).toBe('DETECTED');
    expect(b.revealed('library')).toBe(false);
    value = JSON.stringify({ signals: ['gep-isec'], signalProgress: { id: 'announcements', step: 3 } });
    expect(makeSurvey(storage).signalState('library')).toBe('DETECTED');
  });

  it('keeps discoveries in memory when storage is blocked and rejects unknown artifacts', () => {
    const unavailable = () => { throw new Error('blocked'); };
    const survey = surveyFixture().makeSurvey({ setItem: unavailable, getItem: unavailable });
    resolveSignal(survey, 'gep-isec');
    expect(survey.scan('gep-isec')).toBe(true);
    resolveSignal(survey, 'library');
    expect(survey.scan('library')).toBe(true);
    resolveSignal(survey, 'announcements');
    expect(survey.scan('announcements')).toBe(true);
    expect(survey.nextSignal()).toBeUndefined();
    expect(survey.recover('invalid')).toBe(false);
    expect(survey.recover('teacher-key')).toBe(true);
  });

  it('points all four artifacts at existing activities without replacing the gates', () => {
    const { artifacts, worlds } = surveyFixture();
    expect(artifacts.map(({ form, destination }) => [form, destination])).toEqual([
      ['crystal', 'gep-isec'], ['cube', 'toefl-mini-test'], ['key', 'resources'], ['relic', 'games'],
    ]);
    expect(artifacts.every(({ world, destination }) => worlds.some((w) => w.route === world) &&
      SITE_PAGES.some((page) => page.id === destination))).toBe(true);
    expect(worlds.find((world) => world.route === 'toefl-mini-test')?.gate).toBe('member');
  });
});


describe('sector identities', () => {
  it('gives each sector unique orbital geometry and preserves the four hero palettes', () => {
    const sectors = surveyFixture().worlds.filter((world) => world.sector);
    expect(sectors.every((world) => Boolean(world.signature))).toBe(true);
    expect(new Set(sectors.map((world) => world.signature)).size).toBe(8);
    expect(Object.fromEntries(sectors.filter((world) => ['authority', 'ice', 'neural', 'competition'].includes(world.signature ?? ''))
      .map((world) => [world.signature, world.color]))).toEqual({
      authority: '#ffcf72', ice: '#a9ddff', neural: '#b988ff', competition: '#ff8b46',
    });
  });
});


describe('distance zones and Core routes', () => {
  it('places the requested destinations in order of reach, camera distance and depth', () => {
    const { rings, worlds } = surveyFixture();
    const inRing = (ring: Ring) => worlds.filter((world) => world.ring === ring);
    expect(inRing('inner').map(({ route }) => route)).toEqual(['teacher-command-center', 'kid-grades', 'interactive-demo']);
    expect(inRing('mid').map(({ route }) => route)).toEqual(['toefl-junior-assessments', 'gep-isec', 'library']);
    expect(worlds.filter((world) => world.portal !== undefined).every((world) => world.ring === 'outer')).toBe(true);
    for (const [near, far] of [['inner', 'mid'], ['mid', 'outer']] as const) {
      expect(rings[near].reach).toBeLessThan(rings[far].reach);
      expect(rings[near].flight).toBeLessThan(rings[far].flight);
      expect(Math.max(...inRing(near).map(({ depth }) => depth))).toBeLessThan(Math.min(...inRing(far).map(({ depth }) => depth)));
    }
  });

  it('gives Teacher Studio at least twice the width of the largest planet without changing its gate', () => {
    const { worlds } = surveyFixture();
    const planets = worlds.filter((world) => world.sector);
    const studio = worlds.find(({ route }) => route === 'lms-workspace')!;
    const sizes = planets.map(({ size }) => size);
    expect(Math.max(...sizes) / Math.min(...sizes)).toBeGreaterThan(3);
    expect(studio.size / Math.max(...sizes)).toBeGreaterThanOrEqual(2);
    expect(studio.gate).toBe('teacher');
  });

  it('projects each destination onto its ellipse and traces a curved route between the two endpoints', () => {
    const { orbitPoint, routePath, rings, worlds } = surveyFixture();
    const frame = { x: 160, y: 338, rx: 95, ry: 75 };
    for (const world of worlds) {
      if (!world.ring) continue;
      const point = orbitPoint(frame, world.ring, world.bearing);
      expect(Math.hypot((point.x - frame.x) / frame.rx, (point.y - frame.y) / frame.ry)).toBeCloseTo(rings[world.ring].reach);
    }
    const path = routePath({ x: 160, y: 338 }, { x: 240, y: 338 });
    expect(path).toMatch(/^M 160 338 C /);
    expect(path).toMatch(/ 240 338$/);
    expect(Number(path.split(' ')[5])).toBeGreaterThan(338);
  });
});


describe('rare collectibles', () => {
  it('scatters four unique keepsakes across the three rings without linking to pages or granting access', () => {
    const { collectibles, artifacts, worlds } = surveyFixture();
    expect(collectibles.map(({ name }) => name)).toEqual(['Quantum Crystal', 'Ancient Data Key', 'Lost Archive', 'Knowledge Relic']);
    expect(new Set(collectibles.map(({ ring }) => ring))).toEqual(new Set(['inner', 'mid', 'outer']));
    expect(collectibles.every((item) => !('destination' in item) && !('action' in item) && !('gate' in item))).toBe(true);
    expect(collectibles.some((item) => artifacts.some(({ id }) => id === item.id) || worlds.some(({ route }) => route === item.id))).toBe(false);
  });

  it('honors survey discoveries, migrates existing finds, and records each collectible once', () => {
    const { makeSurvey } = surveyFixture();
    let raw = JSON.stringify({ signals: ['gep-isec'], relics: ['lesson-crystal', 'invalid-id'] });
    const storage = { getItem: () => raw, setItem: (_key: string, value: string) => { raw = value; } };
    const survey = makeSurvey(storage);
    expect(survey.found('lesson-crystal')).toBe(true);
    expect(survey.detectable('ancient-data-key')).toBe(false);
    expect(survey.recover('ancient-data-key')).toBe(false);
    expect(survey.detectable('quantum-crystal')).toBe(true);
    expect(survey.recover('quantum-crystal')).toBe(true);
    expect(survey.recover('quantum-crystal')).toBe(false);
    resolveSignal(survey, 'library');
    expect(survey.scan('library')).toBe(true);
    expect(survey.recover('ancient-data-key')).toBe(true);
    const reloaded = makeSurvey(storage);
    expect(reloaded.found('ancient-data-key')).toBe(true);
    expect(reloaded.found('quantum-crystal')).toBe(true);
    expect(reloaded.found('invalid-id')).toBe(false);
    expect(reloaded.detectable('knowledge-relic')).toBe(false);
    resolveSignal(reloaded, 'announcements');
    expect(reloaded.scan('announcements')).toBe(true);
    expect(reloaded.recover('knowledge-relic')).toBe(true);
  });
});


describe('the Uncharted Echoes', () => {
  it('uses unique site coordinates and points each recovered transmission to the next ring encounter', () => {
    const { echoSites } = surveyFixture();
    expect(echoSites.map(({ kind }) => kind)).toEqual(['Ancient archive', 'Abandoned station', 'Secret AI world', 'Experimental research zone']);
    expect(new Set(echoSites.map(({ coordinates }) => coordinates)).size).toBe(4);
    for (const [i, site] of echoSites.entries()) {
      expect(site.coordinates.startsWith(site.ring.charAt(0).toUpperCase() + '-')).toBe(true);
      expect(site.recording).toBeTruthy();
      expect('destination' in site).toBe(false);
      if (i + 1 < echoSites.length) expect(site.clue).toContain(echoSites[i + 1].coordinates);
    }
  });

  it('decodes strictly in order, syncs through reload, and leaves previously charted sectors and relics intact', () => {
    const { makeSurvey, echoSites } = surveyFixture();
    let saved = JSON.stringify({ signals: ['gep-isec'], relics: ['quantum-crystal'] });
    const storage = { getItem: () => saved, setItem: (_key: string, value: string) => { saved = value; } };
    const survey = makeSurvey(storage);
    const staleTab = makeSurvey(storage);
    expect(survey.decode('glassfield')).toBe(false);
    for (const site of echoSites) {
      expect(survey.nextEcho()?.id).toBe(site.id);
      expect(survey.decode(site.id)).toBe(true);
      expect(survey.decode(site.id)).toBe(false);
    }
    staleTab.refresh();
    expect(staleTab.nextEcho()).toBeUndefined();
    expect(staleTab.decoded('glassfield')).toBe(true);
    const restored = makeSurvey(storage);
    expect(restored.revealed('gep-isec')).toBe(true);
    expect(restored.found('quantum-crystal')).toBe(true);
    expect(restored.nextEcho()).toBeUndefined();
  });

  it('rejects a broken saved sequence and supports exploration when storage is blocked', () => {
    const { makeSurvey } = surveyFixture();
    const blocked = () => { throw new Error('blocked'); };
    const broken = makeSurvey({ getItem: () => JSON.stringify({ echoes: ['palimpsest', 'glassfield', 'waystation'] }), setItem: blocked });
    expect(broken.decoded('palimpsest')).toBe(true);
    expect(broken.decoded('glassfield')).toBe(false);
    expect(broken.nextEcho()?.id).toBe('waystation');
    expect(broken.decode('waystation')).toBe(true);
    const inMemory = makeSurvey({ getItem: blocked, setItem: blocked });
    expect(inMemory.decode('palimpsest')).toBe(true);
    expect(inMemory.nextEcho()?.id).toBe('waystation');
  });
});


it('keeps Dark Matter Planet a sealed Outer Ring report, not a travel destination', () => {
  const sphere = read('public/hologram-navigation.html');
  const page = new DOMParser().parseFromString(sphere, 'text/html');
  const marker = page.querySelector('#galaxy-dark-planet');
  expect(marker?.tagName).toBe('BUTTON');
  expect(marker?.getAttribute('aria-label')).toContain('Locked');
  expect(marker?.hasAttribute('hidden')).toBe(true);
  expect(marker?.hasAttribute('href')).toBe(false);
  expect(sphere).toContain("darkPlanet.visible = expanded && activeRing === 'outer';");
  expect(surveyFixture().worlds.some(({ route }) => /dark-matter/.test(route))).toBe(false);
});
