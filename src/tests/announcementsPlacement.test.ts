import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PAGE_GROUPS, SITE_PAGES, resolveRoute, TEACHER_COMMAND_CENTER_ROUTE } from '../lib/sitePages';

const here = dirname(fileURLToPath(import.meta.url));
const read = (...parts: string[]) => readFileSync(join(here, '..', ...parts), 'utf8');
const appSrc = read('App.tsx');
const holoCss = read('holographic-theme.css');
const boardSrc = read('components', 'AnnouncementBoard.tsx');
const directorySrc = read('components', 'SectionDirectory.tsx');
const sphereSrc = read('..', 'public', 'hologram-navigation.html');

describe('home navigation sphere', () => {
  it('keeps the sphere as the only home scene and presents selected routes as floating panels', () => {
    expect(appSrc.split('<AnnouncementBoard />').length - 1).toBe(1);
    expect(appSrc).toContain('<SectionDirectory immersive galaxyActive={!page');
    expect(appSrc).toContain('cmc-news-earth-slot--sphere');
    expect(appSrc).not.toContain('<SphereCoreMap');
    expect(appSrc).not.toContain('<AiFutureShowcase />');
    expect(holoCss).toContain('cmc-world-panel-rise');
  });

  it('shows a glass module list when a sphere system is selected in embedded mode', () => {
    expect(sphereSrc).toContain('<aside class="panel glass" id="panel" role="region" aria-live="polite"');
    expect(sphereSrc).toContain("'<div class=\"mods\"><div class=\"mods-title\">");
    expect(sphereSrc).toContain('Available in this category');
    expect(sphereSrc).toContain('function renderPanel()');
    expect(sphereSrc).toContain('panelEl.classList.add(\'show\')');
    expect(sphereSrc).toContain('html.embedded .panel {');
    expect(sphereSrc).toContain('html.embedded .panel-actions { display:none !important; }');
    expect(sphereSrc).not.toContain('html.embedded .panel,');
  });

  it('makes the orbiting category names clear and emphasizes the selected system', () => {
    expect(sphereSrc).toContain('font-weight:850;font-size:clamp(14px,1.18vw,17px)');
    expect(sphereSrc).toContain('.node-label.focused .nl-name{font-weight:900;color:#fff');
    expect(sphereSrc).toContain('font-size:clamp(10px,.78vw,12px);font-weight:750');
    expect(sphereSrc).toContain("el.addEventListener('click', function (e) { e.stopPropagation(); focusNode(d.i, -1); });");
  });

  it('uses the uploaded holographic navigation in place of the old card chart', () => {
    expect(directorySrc).toContain('hologram-navigation.html');
    expect(directorySrc).toContain('cmc-sphere-frame');
    expect(directorySrc).toContain('cmc-holo-navigate');
    const sphereComponent = directorySrc.slice(directorySrc.indexOf('export function SectionDirectory()'), directorySrc.indexOf('export function PageBar('));
    expect(sphereComponent).not.toContain('cmc-directory-grid');
    expect(sphereSrc).toContain('Holographic navigation sphere');
  });

  it('links every main site page to an orbiting sphere module', () => {
    const moduleRoutes = [...sphereSrc.matchAll(/\['[^']+',\s*'(?:Online|Active)',\s*'([a-z0-9-]+)'\]/g)]
      .map((match) => match[1]);
    expect(new Set(moduleRoutes)).toEqual(new Set([...SITE_PAGES.map((page) => page.id), TEACHER_COMMAND_CENTER_ROUTE]));
    expect(moduleRoutes).toHaveLength(SITE_PAGES.length + 1);
    expect(sphereSrc).toContain("id: 'classroom', name: 'Teacher Command Center', route: 'teacher-command-center'");
    expect(sphereSrc).toContain("type: 'cmc-holo-panel', open: !!open");
    expect(directorySrc).toContain('cmc-sphere-environment--panel-open');
    expect(holoCss).toContain('.cmc-sphere-environment--panel-open { z-index: 45; }');
  });

  it('keeps News as the first category and preserves the public announcements route', () => {
    expect(PAGE_GROUPS[0].id).toBe('news');
    expect(SITE_PAGES[0].id).toBe('announcements');
    expect(SITE_PAGES[0].group).toBe('news');
    expect(resolveRoute('#announcements')).toBe('announcements');
    expect(resolveRoute('#blog')).toBe('announcements');
    expect(boardSrc).toContain('id="announcements"');
    expect(boardSrc).toContain('Pinned posts stay highlighted at the top.');
  });

  it('validates iframe navigation against real site page ids', () => {
    expect(directorySrc).toContain('SITE_PAGES.some((page) => page.id === message.route)');
    expect(directorySrc).toContain("event.origin !== window.location.origin");
    expect(directorySrc).toContain('event.source !== sphereFrame.current?.contentWindow');
  });
});
