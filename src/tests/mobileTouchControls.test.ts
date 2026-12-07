import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const navbar = read('src/components/Navbar.tsx');
const theme = read('src/holographic-theme.css');
const galaxy = read('src/galaxy.css');
const reader = read('src/components/BookReader.tsx');

describe('mobile touch navigation and zoom controls', () => {
  it('keeps primary navigation links finger-sized and the mobile menu labelled', () => {
    expect(theme).toMatch(/\.cmc-nav-primary \.cmc-nav-link\s*\{[^}]*min-height:\s*44px/s);
    expect(theme).toMatch(/\.cmc-mobile-menu nav a\s*\{\s*min-height:\s*44px;\s*\}/);
    expect(navbar).toContain('aria-controls="cmc-mobile-navigation"');
    expect(navbar).toContain('id="cmc-mobile-navigation"');
    expect(navbar).toContain("mobileMenuOpen ? 'Close mobile navigation menu' : 'Open mobile navigation menu'");
  });

  it('lets vertical page scrolling coexist with custom galaxy pinch zoom', () => {
    expect(galaxy).toMatch(/\.cmc-galaxy-stage\s*\{[^}]*touch-action:\s*pan-y;/s);
    expect(galaxy).not.toMatch(/\.cmc-galaxy-stage\s*\{[^}]*touch-action:\s*pan-y pinch-zoom;/s);
    expect(read('src/components/KnowledgeGalaxy.tsx')).toContain('onPointerDown={onPointerDown}');
  });

  it('exposes both PDF zoom directions on narrow screens', () => {
    expect(reader).toMatch(/onClick=\{\(\) => zoomBy\(-1\)\}[^>]*aria-label="Zoom out"/);
    expect(reader).toMatch(/onClick=\{\(\) => zoomBy\(1\)\}[^>]*aria-label="Zoom in"/);
    expect(reader).not.toMatch(/zoomBy\(-1\)[^>]*hidden sm:grid/);
  });
});
