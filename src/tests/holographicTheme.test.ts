import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const mainSource = readFileSync('src/main.tsx', 'utf8');
const appSource = readFileSync('src/App.tsx', 'utf8');
const theme = readFileSync('src/holographic-theme.css', 'utf8');

describe('site-wide holographic sphere visual system', () => {
  it('loads after the shared component skins so every app route receives it', () => {
    expect(mainSource.indexOf('import "./holographic-theme.css";')).toBeGreaterThan(
      mainSource.indexOf('import "./gold.css";'),
    );
  });

  it('unifies hover cards, quick links, expandable panels, and dialogs', () => {
    expect(theme).toContain('.cmc-app .cmc-card');
    expect(theme).toContain('.cmc-app .cmc-qdrawer-btn:hover');
    expect(theme).toContain('.cmc-app .cmc-grow-card__panel');
    expect(theme).toContain(".cmc-app [role='dialog'] > .relative[class*='rounded-']");
    expect(theme).toContain('var(--iri-bloom)');
  });

  it('removes glass surfaces from the floating site layer while retaining actionable controls', () => {
    expect(theme).toContain('.cmc-world-panel {');
    expect(theme).toContain('background: transparent !important;');
    expect(theme).toContain('.cmc-world-panel :is(.cmc-card');
    expect(theme).toContain('.cmc-core-node {');
    expect(theme).toContain('.cmc-world-panel .cmc-page-bar');
  });

  it('animates selected route content into a floating panel and respects reduced motion', () => {
    expect(theme).toContain('animation: cmc-world-panel-rise .62s');
    expect(theme).toContain('@keyframes cmc-world-panel-rise');
    expect(theme).toContain('.cmc-world-panel--standalone');
    expect(theme).toContain('@media (prefers-reduced-motion: reduce)');
  });

  it('lets passive world content pass pointer gestures through while keeping controls interactive', () => {
    expect(theme).toContain('.cmc-app .cmc-world-panel { pointer-events: none; }');
    expect(theme).toContain('.cmc-app .cmc-world-panel * { pointer-events: none !important; }');
    expect(theme).toContain(".cmc-app .cmc-world-panel :is(a, button, input, select");
    expect(theme).toContain('pointer-events: auto !important;');
  });

  it('uses open spatial layers instead of frosted dashboard slabs', () => {
    const spatial = theme.slice(theme.indexOf('SPATIAL DASHBOARD'));
    expect(spatial).toContain('background: transparent !important;');
    expect(spatial).toContain('backdrop-filter: none !important;');
    expect(spatial).toContain('.cmc-app .cmc-world-panel,');
    expect(spatial).toContain('.cmc-app :is(.cmc-card, .cmc-glass');
    expect(spatial).toContain('.cmc-app::after {');
    expect(spatial).toContain('@keyframes cmc-spatial-beams');
    expect(spatial).toContain('.cmc-app [class*="backdrop-blur"]');
  });

  it('keeps the light-mode navigation rail, controls, and site name readable above the scene', () => {
    expect(theme).toContain('html.light .cmc-app .cmc-nav.cmc-nav-scrolled');
    expect(theme).toContain('background: linear-gradient(145deg, rgba(250,253,255,.99)');
    expect(theme).toContain('z-index: 70 !important;');
    expect(theme).toContain('html.light .cmc-app .cmc-nav-wordmark');
    expect(theme).toContain('color: #172d47 !important;');
    expect(theme).toContain('[class*="bg-slate-900/90"]');
  });

  it('keeps light mode readable in the cyan-blue-violet spatial palette', () => {
    expect(theme).toContain('--spatial-cyan: #087d99;');
    expect(theme).toContain('--spatial-violet: #7152b8;');
    expect(theme).toContain('--iri-d: #a9489d;');
    expect(theme).toContain('color: #1d2f49 !important;');
    expect(theme).toContain('html.light .cmc-app .cmc-intelligence-module');
  });

  it('applies one readable dark/light spatial skin to every page opened from the sphere', () => {
    expect(appSource).toContain('<div className="cmc-page-body">{body}</div>');
    expect(theme).toContain('--route-face: rgba(8, 20, 37, .9);');
    expect(theme).toContain('--route-face: rgba(244, 249, 252, .96);');
    expect(theme).toContain('.cmc-app .cmc-page-body :is(h1, h2, h3, h4)');
    expect(theme).toContain('.cmc-app .cmc-page-body :is(.cmc-card, .cmc-glass, .glass-panel');
    expect(theme).toContain('backdrop-filter: none !important;');
  });

  it('keeps linked-page hero boards clear without heavy frosted blur', () => {
    expect(theme).toContain('.cmc-app .cmc-page-body .cmc-board-pane');
    expect(theme).toContain('backdrop-filter: none;');
    expect(theme).toContain('width: min(68%, 760px);');
  });
});
