import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SITE_PAGES } from '../lib/sitePages';
const commandCenterCss = readFileSync('src/components/command-center.css', 'utf8');

function luminance(hex: string) {
  const channels = hex.match(/[0-9a-f]{2}/gi)!.map((part) => parseInt(part, 16) / 255);
  const linear = channels.map((value) => value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
  return linear[0] * 0.2126 + linear[1] * 0.7152 + linear[2] * 0.0722;
}
function contrastRatio(foreground: string, background: string) {
  const values = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

const mainSource = readFileSync('src/main.tsx', 'utf8');
const appSource = readFileSync('src/App.tsx', 'utf8');
const tokens = readFileSync('public/assets/css/cmc-system.css', 'utf8');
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
    expect(theme).toContain('.cmc-app .cmc-world-panel:not([data-learning-surface]) * { pointer-events: none !important; }');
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
    expect(tokens).toContain('--iri-d: #12F7D6;');
    expect(theme).toContain('color: #1d2f49 !important;');
    expect(theme).toContain('html.light .cmc-app .cmc-intelligence-module');
  });

  it('applies one readable dark/light spatial skin to every page opened from the sphere', () => {
    expect(appSource).toContain('<div className="cmc-page-body">{body}</div>');
    expect(theme).toContain('--route-face: var(--cmc-card-face);');
    expect(tokens).toContain('--cmc-card-face: rgba(10, 20, 35, .70);');
    expect(theme).toContain('.cmc-app .cmc-page-body :is(h1, h2, h3, h4)');
    expect(theme).toContain('.cmc-app .cmc-page-body :is(.cmc-card, .cmc-glass, .glass-panel');
    expect(theme).toContain('backdrop-filter: none !important;');
  });

  it('keeps linked-page hero boards clear without heavy frosted blur', () => {
    // GlassPage renders main.cmc-subpage > section.cmc-board > .cmc-board-pane
    // on the standalone pages, so the rule has to target that element directly.
    // The old `.cmc-page-body` prefix matched nothing there and the .84-alpha
    // smoke in glass.css kept painting a panel over the sphere.
    const paneRule = /\.cmc-app \.cmc-board-pane \{([^}]*)\}/.exec(theme);
    expect(paneRule).not.toBeNull();
    expect(paneRule![1]).toContain('background: transparent;');
    expect(paneRule![1]).toContain('backdrop-filter: none;');
    expect(paneRule![1]).toContain('width: min(68%, 760px);');
  });

  it('gives all linked routes raised light card faces and preserves readable ink', () => {
    // The retired in-app command-centre world must not sit in the app's route
    // table any more: the deck is a standalone page, so the shell reports a
    // plain page or home.
    expect(appSource).toContain("data-route={page && body ? page.id : 'home'}");
    expect(appSource).toContain('<TeacherCommandCenterHandoff pageHref={TEACHER_COMMAND_CENTER_PAGE} />');
    expect(SITE_PAGES.length).toBeGreaterThan(20);
    expect(theme).toContain('html.light .cmc-app :is(.cmc-card, .cmc-glass, .glass-panel');
    expect(theme).toContain('background: var(--cmc-card-face) !important;');
    expect(theme).toContain('transform: perspective(1100px) translate3d(0,-5px,16px);');
    expect(theme).toContain('html.light .cmc-app .cmc-game-card-3d:hover');
    expect(theme).toContain('.cmc-app .cmc-page-body :is(h1, h2, h3, h4)');
    expect(theme).toContain('--route-ink: var(--cmc-ink);');
    expect(theme).toContain('--route-copy: var(--cmc-copy);');
  });

  it('keeps shared route ink above WCAG AA contrast on both light and dark card faces', () => {
    expect(contrastRatio('#12233B', '#EFF7FF')).toBeGreaterThan(7);
    expect(contrastRatio('#263D56', '#EFF7FF')).toBeGreaterThan(4.5);
    expect(contrastRatio('#FFFFFF', '#192A42')).toBeGreaterThan(10);
    expect(contrastRatio('#D8E6F3', '#192A42')).toBeGreaterThan(8);
  });

  it('uses a bright console stage and opaque 3D stats/panels in light mode', () => {
    const lightStage = commandCenterCss.match(/html\.light \.cmc-cmdc::before\{([\s\S]*?)\}/)?.[1] ?? '';
    expect(lightStage).not.toBe('');
    expect(lightStage).not.toContain('rgba(1,4,14,.62)');
    expect(commandCenterCss).toContain('html.light .cmc-cmdc .cmcdc-stat,');
    expect(commandCenterCss).toContain('background-color:rgba(255,255,255,.96)!important;');
    expect(commandCenterCss).toContain('transform:translateZ(44px)');
    expect(commandCenterCss).toContain('transform:translateZ(34px)');
  });
});
