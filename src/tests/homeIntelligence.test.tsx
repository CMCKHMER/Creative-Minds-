import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PAGE_GROUPS, SITE_PAGES } from '../lib/sitePages';
import { Phase1NexusHome } from '../components/Phase1NexusHome';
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
    // The interactive cockpit belongs only to the home world; the command-centre
    // route is a hand-off to its own page and must not render a second home UI.
    expect(appSource).toContain('{!page && !isTeacherCommandCenter && (');
    expect(appSource).toContain('<Phase1NexusHome');
    expect(appSource).not.toContain('<TeacherCommandCenter />');
    expect(appSource).toContain('<NewsSidePanel onSeeAll={openNewsPage} />');
  });

  it('renders the accessible four-node cockpit with live destination totals and real app actions', () => {
    const markup = renderToStaticMarkup(createElement(Phase1NexusHome, {
      onOpenCore: vi.fn(),
      onOpenQuickLinks: vi.fn(),
      onOpenWorldExplorer: vi.fn(),
      onNavigate: vi.fn(),
    }));
    expect(markup).toContain('aria-label="CMC NEXUS home cockpit"');
    expect(markup).toContain('THE EDUCATION INTERNET');
    expect(markup).toContain('NEXUS');
    expect(markup).toContain('KHMER HISTORY ARCHIVE');
    expect(markup).toContain('ABOUT CMC');
    expect(markup).toContain('CMC AI CORE');
    expect(markup).toContain('INTELLIGENCE SYSTEMS');
    expect(markup).toContain('aria-label="Live network telemetry"');
    expect(markup).toContain(`${SITE_PAGES.length} <small>nodes</small>`);
    expect(markup).toContain(`${String(PAGE_GROUPS.length).padStart(2, '0')} <small>tracks</small>`);
    expect(markup).toContain('nexus-node-plate nexus-touch-target');
    expect(markup).toContain('aria-label="Galaxy view controls"');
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
