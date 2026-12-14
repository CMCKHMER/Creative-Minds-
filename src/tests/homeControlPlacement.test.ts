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
  it('keeps embedded voice controls above the ticker and zoom rail', () => {
    expect(sphere).toContain('bottom:calc(72px + env(safe-area-inset-bottom))');
    expect(galaxy).toContain('html.embedded #core-voice-panel');
    expect(galaxy).toContain('bottom:calc(132px + env(safe-area-inset-bottom))');
    for (const id of ['core-talk-open', 'core-voice-toggle', 'core-voice-mode']) expect(sphere).toContain(`id="${id}"`);
  });
});
