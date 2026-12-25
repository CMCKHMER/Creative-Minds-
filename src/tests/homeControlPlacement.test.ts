import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const theme = readFileSync('src/holographic-theme.css', 'utf8');
const spotlight = readFileSync('src/components/spotlight-carousel.css', 'utf8');
const homeLayout = readFileSync('src/components/home-news-layout.css', 'utf8');
const typography = readFileSync('src/components/nexus-typography.css', 'utf8');
const motion = readFileSync('src/components/core-living-motion.css', 'utf8');
const galaxy = readFileSync('public/assets/css/cmc-galaxy.css', 'utf8');
const sphere = readFileSync('public/hologram-navigation.html', 'utf8');

describe('home control placement', () => {
  it('reserves separate shortcut rows and bounds the parked Spotlight below them', () => {
    for (const name of ['node--teacher', 'node--learning', 'module--assessment', 'node--knowledge', 'module--analytics', 'node--assessment']) expect(theme).toContain(`.cmc-intelligence-${name}`);
    for (const variable of ['--cmc-rail-top', '--cmc-rail-size', '--cmc-rail-step']) {
      expect(theme).toContain(variable);
      expect(spotlight).toContain(variable);
    }
    expect(spotlight).toContain('.cmc-spotlight--parked .cmc-spotlight__panel');
    expect(spotlight).toContain('overflow-y: auto');
    // The third 88px control finishes before the bounded Spotlight starts.
    for (const height of [768, 926, 1080]) {
      const top = Math.max(190, height * .22, 128 + 36);
      const step = Math.min(94, Math.max(86, height * .09));
      const railBottom = top + 2 * step + 88;
      const panelHeight = Math.min(303, Math.max(44, height - 58 - railBottom - 12));
      expect(height - 58 - panelHeight).toBeGreaterThanOrEqual(railBottom + 12);
    }
  });
  it('places the AI launcher beneath the projected sphere and unfolds destinations from it', () => {
    expect(theme).toContain('.cmc-app[data-route=\'home\'] .cmc-intelligence-node--ai { top: var(--cmc-ai-launcher-top, var(--cmc-rail-top));');
    expect(theme).toContain(".cmc-app[data-route='home'] .cmc-intelligence-overlay[data-pathways-open='false'] .cmc-intelligence-destinations");
    expect(theme).toContain(".cmc-app[data-route='home'] .cmc-intelligence-overlay[data-pathways-open='true'] .cmc-intelligence-destinations");
    expect(theme).toContain('top 1.75s cubic-bezier(.16,.8,.24,1) var(--destination-delay)');
    expect(theme).toContain('--destination-delay: 750ms');
    expect(motion).toContain('@keyframes cmc-pathway-space-drift');
    expect(motion).toContain('transform:translateX(-50%)!important');
    expect(motion).toContain('translate:none!important');
    expect(theme).toContain('--cmc-rail-top: max(190px, 22vh, calc(var(--cmc-home-header-bottom, 128px) + 36px))');
    expect(theme).toContain('--cmc-rail-top: max(180px, calc(var(--cmc-home-header-bottom, 128px) + 30px))');
    expect(typography).toContain('--cmc-rail-top: max(190px, 22vh, calc(var(--cmc-home-header-bottom, 128px) + 36px))');
    expect(motion).toContain('left: clamp(22px, 18vw, 300px)');
    expect(motion).toContain('left: calc(100% - clamp(22px, 18vw, 300px) - var(--cmc-rail-size, 88px))');
    expect(homeLayout).toContain('--cmc-rail-top: max(200px, 28vh, calc(var(--cmc-home-header-bottom, 128px) + 112px))');
    expect(galaxy).toContain('inset: var(--galaxy-controls-top) 0 auto');
    expect(galaxy).toContain('calc(var(--galaxy-header-clearance, 0px) + 12px)');
  });
  it('keeps galaxy labels and home launchers readable without changing their interactions', () => {
    expect(sphere).toContain('.node-label[data-section="classroom"] .nl-name');
    expect(sphere).toContain('-webkit-text-stroke:.55px rgba(2,6,16,.98)');
    expect(galaxy).toContain('justify-content: flex-start;');
    expect(galaxy).toContain('.galaxy-flight { justify-content: flex-start; padding-inline: 12px; }');
    expect(galaxy).toContain('text-shadow: 0 1px 3px #021121, 0 0 5px #021121, 0 0 6px #14659a;');
    expect(theme).toContain('.cmc-news-earth-launch__eyebrow { display: inline-flex; align-items: center; gap: 4px; }');
    expect(theme).toContain('white-space: nowrap;');
    const home = readFileSync('src/components/home-command-phase1.css', 'utf8');
    expect(home).toContain('.cmc-news-earth-launch__meta {\n  display: grid !important;');
    expect(home).toContain('line-height: 1.4;');
    expect(home).toContain('bottom: calc(64px + env(safe-area-inset-bottom));');
    expect(home).toContain('left: max(20px, env(safe-area-inset-left));');
    expect(home).toContain(".cmc-app[data-route='home'] .cmc-spotlight--parked {");
    expect(home).toContain('52px + 24px');
    expect(sphere).toContain('-webkit-text-stroke:.45px rgba(2,6,16,.95)');
    expect(spotlight).toContain('.cmc-spotlight--parked { left: 90px; }');
    expect(spotlight).toContain('white-space: normal;');
    expect(spotlight).toContain('overflow-wrap: anywhere;');
    expect(readFileSync('src/components/mobile-home.css', 'utf8')).toContain('width:min(320px, calc(100vw - 110px))');
  });
  it('stacks embedded voice and zoom controls above the World button on the left', () => {
    // Stack, bottom-up: World launch as docked on the home route (left
    // 20px, bottom 64px, 52x44 — home-command-phase1.css) → collapsed
    // voice button (bottom 118px) → zoom/reset rail (bottom 172px), every
    // button the same 52x44 box. Bottom-right is left clear for Nova.
    expect(sphere).toContain('bottom:calc(172px + env(safe-area-inset-bottom))');
    expect(galaxy).toContain('html.embedded #core-voice-panel');
    expect(galaxy).toContain('bottom:calc(118px + env(safe-area-inset-bottom))');
    expect(galaxy).toContain('width:52px; height:44px');
    expect(galaxy).toContain('html.embedded .zoom-step { width:52px; height:44px; border-radius:12px;');
    // No rule may anchor the panel at the old bottom-right-era positions,
    // and the stylesheet is version-queried so the SW cache cannot serve it stale.
    expect(galaxy).not.toContain('bottom:calc(132px');
    expect(galaxy).toContain('html.embedded[data-scrolled-past="true"] #core-voice-panel');
    expect(galaxy).toContain('html.embedded[data-scrolled-past="true"] .bottom');
    expect(sphere).toContain('cmc-galaxy-scroll');
    expect(galaxy).not.toContain('bottom:calc(218px');
    expect(sphere).not.toContain('bottom:calc(296px');
    expect(sphere).toContain('./assets/css/cmc-galaxy.css?v=167');
    for (const id of ['core-talk-open', 'core-voice-toggle', 'core-voice-mode']) expect(sphere).toContain(`id="${id}"`);
  });
});
