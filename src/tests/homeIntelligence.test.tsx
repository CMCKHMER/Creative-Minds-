import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SITE_PAGES } from '../lib/sitePages';
import { IntelligenceOverlay } from '../components/IntelligenceOverlay';
import { Footer } from '../components/Footer';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const sourceRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const appSource = readFileSync(join(sourceRoot, 'App.tsx'), 'utf8');
const themeSource = readFileSync(join(sourceRoot, 'holographic-theme.css'), 'utf8');
const htmlSource = readFileSync(join(sourceRoot, '..', 'index.html'), 'utf8');

describe('living education network shell', () => {
  it('keeps the navigation sphere mounted and adds the intelligence layer only on home', () => {
    expect(appSource).toContain('<SectionDirectory immersive galaxyActive={!page');
    // The intelligence layer belongs to the home world only; the command-centre
    // route is a hand-off to its own page and must not double the overlay.
    expect(appSource).toContain('{!page && <IntelligenceOverlay />}');
    expect(appSource).not.toContain('<TeacherCommandCenter />');
    expect(appSource).toContain('<NewsSidePanel onSeeAll={openNewsPage} />');
  });

  it('provides accessible, real pathways around the navigation sphere', () => {
    const markup = renderToStaticMarkup(createElement(IntelligenceOverlay));
    expect(markup).toContain('aria-label="Creative Minds Network intelligence layer"');
    expect(markup).toContain('THE EDUCATION INTERNET');
    expect(markup).toContain('cmc-intelligence-brand-name');
    expect(markup).toContain('NEXUS');
    expect(markup).toContain('Drag to explore');
    expect(markup).toContain('cmc-intelligence-orbit--cyan');
    expect(markup).toContain('cmc-intelligence-orbit--violet');
    expect(markup).toContain('ASSESSMENT MODULE');
    expect(markup).toContain('CLASS ANALYTICS');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-controls="cmc-intelligence-destinations"');
    expect(markup.match(/data-pathway-destination=/g)).toHaveLength(6);
    expect(markup).toContain('href="#features"');
    expect(markup).toContain(`${SITE_PAGES.length}</strong> linked destinations`);
    const hrefs = [...markup.matchAll(/href="#([a-z0-9-]+)"/g)].map((match) => match[1]);
    expect(hrefs.length).toBeGreaterThanOrEqual(5);
    for (const href of hrefs) expect(SITE_PAGES.some((page) => page.id === href), href).toBe(true);
  });

  it('keeps Universe Activity above the sphere on home and standalone pages', () => {
    expect(appSource).toContain("import { TickerBanner } from './components/TickerBanner';");
    expect(appSource.match(/<TickerBanner onOpenTeacherPass=/g)).toHaveLength(2);
    expect(themeSource).toContain(".cmc-app [aria-label='Live activity ticker'] {");
    expect(themeSource).toContain('z-index: 65 !important;');
    expect(themeSource).toContain('html.light .cmc-app [aria-label=\'Live activity ticker\']');
  });

  it('gives floating quick links readable HUD cards and section text compact panels', () => {
    expect(themeSource).toContain('.cmc-app .cmc-intelligence-node,');
    expect(themeSource).toContain('.cmc-app .cmc-qdrawer-btn {');
    expect(themeSource).toContain('background: var(--cmc-card-face) !important;');
    expect(themeSource).toContain('.cmc-app .cmc-section :is(header, article');
    expect(themeSource).toContain('html.light .cmc-app .cmc-intelligence-node');
  });

  it('layers orbital data tracks, test modules, and live analytics around the sphere', () => {
    expect(themeSource).toContain('.cmc-intelligence-orbit {');
    expect(themeSource).toContain('@keyframes cmc-intelligence-orbit-spin');
    expect(themeSource).toContain('.cmc-intelligence-module--assessment');
    expect(themeSource).toContain('.cmc-intelligence-module--analytics');
    expect(themeSource).toContain('@keyframes cmc-module-float-a');
    expect(themeSource).toContain('.cmc-intelligence-telemetry');
    expect(themeSource).toContain(".cmc-app[data-route='home'] .cmc-intelligence-module {");
    expect(themeSource).toContain('background: var(--cmc-marble-face) !important;');
    expect(themeSource).toContain('cmc-intelligence-orbit,\n  .cmc-intelligence-module { animation: none !important; }');
  });

  it('turns the footer into a keyboard-accessible network hub without dropping callback links', () => {
    const markup = renderToStaticMarkup(createElement(Footer, {
      onOpenQuickLinks: vi.fn(),
      onOpenTeacherPass: vi.fn(),
    }));
    expect(markup).toContain('NETWORK HUB · KNOWLEDGE ROUTES');
    expect(markup).toContain('aria-label="Network hub pathways"');
    expect(markup).toContain('Teacher Studio');
    expect(markup).toContain('Student Pathways');
    expect(markup).toContain('Privacy information for this preview');
    expect(markup).toContain('cmc-footer-brand-card');
    expect(markup.match(/cmc-footer-link-card/g)).toHaveLength(4);
    expect(markup).toContain('cmc-footer-legal');
    expect(themeSource).toContain('.cmc-app footer.cmc-network-footer .cmc-footer-link-card');
    expect(themeSource).toContain('background: var(--cmc-card-face) !important;');
  });

  it('defaults to the midnight universe while preserving an explicitly saved light theme', () => {
    expect(htmlSource).toContain('localStorage.getItem(\'cmc-theme\') === \'light\'');
    expect(htmlSource).toContain('document.documentElement.classList.remove(\'light\')');
    expect(htmlSource).toContain('content="#02040c"');
  });

  it('respects reduced motion and colors the network by learning layer', () => {
    expect(themeSource).toContain('--holo-learning: var(--iri-a)');
    expect(themeSource).toContain('--holo-ai: var(--iri-c)');
    expect(themeSource).toContain('--holo-achievement: var(--iri-b)');
    expect(themeSource).toContain('--holo-community: var(--iri-d)');
    expect(themeSource).toMatch(/prefers-reduced-motion:\s*reduce[\s\S]*?\.cmc-intelligence-routes path \{ animation: none; \}/);
  });
});
