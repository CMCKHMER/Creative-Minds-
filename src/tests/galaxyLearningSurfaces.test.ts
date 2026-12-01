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
  it('has eight mapped sectors and two additional clearance gateways', () => {
    const routes = [...worldScript.matchAll(/route: '([^']+)'/g)].map((match) => match[1]);
    expect(new Set(routes).size).toBe(11);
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
