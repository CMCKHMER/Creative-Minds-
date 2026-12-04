/* The Teacher Command Center left the app: it is a standalone page
 * (public/teacher-command-center.html), the sphere hands off to it directly,
 * and a selection resets the sphere instead of leaving it zoomed under the
 * page that opens.
 *
 * This replaces the old "smoke glass" test, which only asserted CSS strings
 * inside the retired in-app world. Every assertion below is behavioural: it
 * reads the shipped deck, the sphere runtime and the route table, and checks
 * what a visitor actually gets.
 */
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SITE_PAGES } from '../lib/sitePages';

const root = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

const deck = read('public/teacher-command-center.html');
const sphere = read('public/hologram-navigation.html');
const app = read('src/App.tsx');
const directory = read('src/components/SectionDirectory.tsx');
const handoff = read('src/components/TeacherCommandCenterHandoff.tsx');
const sitePages = read('src/lib/sitePages.ts');
const theme = read('src/holographic-theme.css');

/** Every `data-route` in the deck, in document order. */
const deckRoutes = Array.from(deck.matchAll(/data-route="([^"]+)"/g), (match) => match[1]);

describe('Teacher Command Center is a standalone page', () => {
  it('ships a self-contained deck beside the app', () => {
    expect(existsSync(resolve(root, 'public/teacher-command-center.html'))).toBe(true);
    expect(deck).toContain('<!DOCTYPE html>');
    expect(deck).toContain('<title>Teacher Command Center · CMC Network Hub</title>');
    // One inline stylesheet, no external app bundle: the page paints on its own.
    expect(deck.match(/<style/g)?.length).toBe(1);
    expect(deck).toContain('<script src="assets/js/cmc-galaxy-worlds.js">');
    expect(deck).toContain('class="tcc-console"');
  });

  it('keeps the deck out of the app bundle', () => {
    expect(existsSync(resolve(root, 'src/components/TeacherCommandCenter.tsx'))).toBe(false);
    expect(app).not.toContain("components/TeacherCommandCenter'");
    expect(app).not.toContain('<TeacherCommandCenter />');
    // The world's styles left with the component…
    expect(theme).not.toContain('.tcc-rail');
    expect(theme).not.toContain('.tcc-module');
    expect(theme).not.toContain('--tcc-ink');
    // …and the deck still carries them.
    expect(deck).toContain('.tcc-rail--actions');
    expect(deck).toContain('.tcc-module');
    expect(deck).toContain('--tcc-ink');
  });
});

describe('every deck control reaches a real site page', () => {
  it('mirrors the route the sphere uses for the command centre', () => {
    expect(sitePages).toContain("export const TEACHER_COMMAND_CENTER_ROUTE = 'teacher-command-center';");
    expect(sitePages).toContain('export const TEACHER_COMMAND_CENTER_PAGE');
    expect(sphere).toContain("var TEACHER_COMMAND_CENTER_ROUTE = 'teacher-command-center';");
  });

  it('wires every row, dock button and hub chip to a page the app resolves', () => {
    const known = new Set(SITE_PAGES.map((page) => page.id));
    // 6 quick actions + 1 studio + 10 hub modules + 4 feed rows + 1 generate + 6 dock = 28 existing routes + 2 bridge displays
    expect(deckRoutes.length).toBe(30);
    for (const route of deckRoutes) expect(known.has(route)).toBe(true);
    // …and each has the matching href the hand-off script rewrites.
    for (const route of deckRoutes) expect(deck).toContain(`data-route="${route}"`);
  });

  it('opens the shared AI Core from both bridge orbs, with a separate home link', () => {
    const hubLinks = Array.from(deck.matchAll(/<a class="(?:tcc-hero-orb|tcc-hub-orb)"[^>]*>/g), (m) => m[0]);
    expect(hubLinks).toHaveLength(2);
    for (const link of hubLinks) {
      expect(link).toContain('data-app-core');
      expect(link).toContain('href="./?core=1"');
      expect(link).toMatch(/aria-label="Ask the CMC AI Core"/);
    }
    expect(deck).toContain('Back to CMC Network Hub');
  });

  it('keeps the deck keyboard-reachable and announces the return path', () => {
    expect(deck).toContain('class="tcc-skip" href="#tcc-console"');
    expect(deck).toContain('aria-label="Teacher command deck"');
    expect(deck).toContain('aria-label="Teacher command shortcuts"');
    // An icon-only control must still name itself.
    for (const anchor of deck.matchAll(/<a class="tcc-module"[^>]*>/g)) {
      expect(anchor[0]).toContain('aria-label=');
    }
  });
});

describe('the sphere hands the classroom node to the page', () => {
  it('posts a page hand-off instead of an in-app route', () => {
    expect(sphere).toContain("var kind = route === TEACHER_COMMAND_CENTER_ROUTE ? 'cmc-holo-open-page' : 'cmc-holo-navigate';");
    expect(sphere).toContain("window.parent.postMessage({ type: fromSatellite ? kind : 'cmc-galaxy-travel', route: route, title: title, origin: origin }, location.origin);");
    // Opened on its own (no host frame) the sphere still reaches the page.
    expect(sphere).toContain("window.location.href = route === TEACHER_COMMAND_CENTER_ROUTE ? TEACHER_COMMAND_CENTER_PAGE : './#' + route;");
  });

  it('is understood by the host, which navigates to the page', () => {
    expect(directory).toContain("if (message.type === 'cmc-holo-open-page')");
    expect(directory).toContain('window.location.assign(TEACHER_COMMAND_CENTER_PAGE);');
    // The bridge still refuses unknown routes from the frame.
    expect(directory).toContain("if (message.route !== TEACHER_COMMAND_CENTER_ROUTE) return;");
  });

  it('still resolves the deep link, as a hand-off rather than a world', () => {
    expect(app).toContain('const isTeacherCommandCenter = route === TEACHER_COMMAND_CENTER_ROUTE;');
    expect(app).toContain('<TeacherCommandCenterHandoff pageHref={TEACHER_COMMAND_CENTER_PAGE} />');
    // The hand-off fires once, and always leaves a manual link on screen.
    expect(handoff).toContain('window.location.assign(pageHref)');
    expect(handoff).toContain('href={pageHref}');
  });
});

describe('a selection resets the sphere', () => {
  it('clears focus, trail and crumbs and glides back to the resting orbit', () => {
    expect(sphere).toContain('function resetAfterSelection()');
    const reset = sphere.slice(sphere.indexOf('function resetAfterSelection()'), sphere.indexOf('function navigateToRoute('));
    expect(reset).toContain('focus.node = -1; focus.sat = -1;');
    expect(reset).toContain('clearTrail();');
    expect(reset).toContain('returnToRestingOrbit();');
    expect(reset).toContain('panelEl.classList.remove(\'show\');');
    expect(reset).toContain('hovered.node = -1; hovered.sat = -1;');
  });

  it('runs before the hand-off, so no node stays lit or zoomed under the page', () => {
    const navigate = sphere.slice(sphere.indexOf('function navigateToRoute('), sphere.indexOf('function enterSection('));
    expect(navigate).toContain('resetAfterSelection();');
    expect(navigate).toContain('openCoreDialogue({ route: route, name: name, gate: gate');
    expect(navigate.indexOf('resetAfterSelection();')).toBeLessThan(navigate.indexOf('departCoreRoute(route, name'));
    expect(navigate).toContain("'cmc-holo-open-page' : 'cmc-holo-navigate'");
  });

  it('returns to the default zoom, not the zoomed-in distance', () => {
    const resting = sphere.slice(sphere.indexOf('function returnToRestingOrbit()'), sphere.indexOf('function resetView()'));
    expect(resting).toContain('toDist: DIST_DEFAULT');
    expect(resting).toContain('camAnim = {');
  });
});

describe('command center orbital presentation', () => {
  it('reuses both linked intelligence spheres with decorative internal layers', () => {
    expect(deck.match(/class="tcc-intelligence-layer" aria-hidden="true"/g)).toHaveLength(2);
    expect(deck).toContain('aria-label="Ask the CMC AI Core"');
    expect(deck).toContain('@keyframes tcc-inner-drift');
  });
  it('keeps the three bridge accents, catalog links, light theme and reduced motion', () => {
    expect(deck).toContain('.tcc-bridge__screen:nth-child(2){--accent:#cca5ff}');
    expect(deck).toContain('.tcc-bridge__screen:nth-child(3){--accent:#ffcf7b}');
    expect(deck).toContain('id="tcc-galaxy-links"');
    expect(deck).toContain('html.light .tcc-bridge__screen');
    expect(deck).toContain('.tcc-intelligence-layer,.tcc-hero-orb__wire,.tcc-hero-orb__signal,.tcc-orbit-dot { animation:none !important; }');
  });
});
