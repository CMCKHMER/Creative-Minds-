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
  const context = { window: { location: address }, document: page, localStorage, URL };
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
    for (const value of surfaceVariables) expect(value).toMatch(/^#[a-f\d]{6}$/i);
    expect(read('src/App.tsx')).toContain('LEARNING_SURFACE_ROUTES.has(route)');
    expect(read('src/App.tsx')).toContain('LEARNING_SURFACE_ROUTES.has(page.id)');
  });
});

interface Survey {
  nextSignal: () => string | undefined;
  revealed: (id: string) => boolean;
  found: (id: string) => boolean;
  scan: (id: string) => boolean;
  recover: (id: string) => boolean;
}

function surveyFixture() {
  const context = {
    window: {} as { CMCGalaxy: {
      makeSurvey: (storage: Pick<Storage, 'getItem' | 'setItem'>) => Survey;
      surveyKey: string;
      artifacts: { id: string; world: string; destination: string; form: string }[];
      worlds: { route: string; gate?: string; sector?: boolean; signature?: string; color: string }[];
    } },
    document,
  };
  runInNewContext(worldScript, context);
  return context.window.CMCGalaxy;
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
    expect(survey.scan('gep-isec')).toBe(true);
    expect(survey.scan('gep-isec')).toBe(false);
    expect(survey.recover('lesson-crystal')).toBe(true);
    expect(survey.recover('lesson-crystal')).toBe(false);
    const restored = makeSurvey(localStorage);
    expect(restored.revealed('gep-isec')).toBe(true);
    expect(restored.found('lesson-crystal')).toBe(true);
    expect(restored.nextSignal()).toBe('library');
  });

  it('keeps discoveries in memory when storage is blocked and rejects unknown artifacts', () => {
    const unavailable = () => { throw new Error('blocked'); };
    const survey = surveyFixture().makeSurvey({ setItem: unavailable, getItem: unavailable });
    expect(survey.scan('gep-isec')).toBe(true);
    expect(survey.scan('library')).toBe(true);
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
