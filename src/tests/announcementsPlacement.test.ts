import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { PAGE_GROUPS, SITE_PAGES, resolveRoute } from '../lib/sitePages';

const here = dirname(fileURLToPath(import.meta.url));
const read = (...parts: string[]) => readFileSync(join(here, '..', ...parts), 'utf8');
const appSrc = read('App.tsx');
const boardSrc = read('components', 'AnnouncementBoard.tsx');
const directorySrc = read('components', 'SectionDirectory.tsx');
const sphereSrc = read('..', 'public', 'hologram-navigation.html');

describe('home navigation sphere', () => {
  it('keeps the sphere persistent and places the home graph before the feature story', () => {
    expect(appSrc.split('<AnnouncementBoard />').length - 1).toBe(1);
    const sphere = appSrc.indexOf('<SectionDirectory immersive />');
    const graph = appSrc.indexOf('<SphereCoreMap');
    const hero = appSrc.indexOf('sidePanel={<NewsSidePanel onSeeAll={openNewsPage} />}');
    const showcase = appSrc.indexOf('<AiFutureShowcase />');
    expect(sphere).toBeGreaterThan(-1);
    expect(graph).toBeGreaterThan(sphere);
    expect(hero).toBeGreaterThan(graph);
    expect(showcase).toBeGreaterThan(hero);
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
    expect(new Set(moduleRoutes)).toEqual(new Set(SITE_PAGES.map((page) => page.id)));
    expect(moduleRoutes).toHaveLength(SITE_PAGES.length);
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
