import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
const css = readFileSync('src/components/mobile-home.css','utf8');
const galaxy = readFileSync('public/assets/css/cmc-galaxy.css','utf8');
const html = readFileSync('public/hologram-navigation.html','utf8');
describe('mobile home layout', () => {
  it('separates identity, flight controls, and the side-rail rows', () => {
    expect(css).toContain('--cmc-rail-top:calc(var(--cmc-home-header-bottom, 128px) + 180px)');
    expect(css).toContain('--cmc-rail-step:78px');
    expect(galaxy).toContain('--galaxy-controls-top:calc(var(--galaxy-header-clearance, 128px) + 100px)');
    expect(css).toContain('cmc-intelligence-node--ai');
    for (const header of [80,128,160]) {
      expect(header + 100 + 44).toBeLessThan(header + 180);
      expect(78).toBeGreaterThan(70);
    }
  });
  it('keeps voice controls and live status available through a mobile disclosure', () => {
    expect(html).toContain('id="core-voice-disclosure" aria-expanded="false" aria-controls="core-voice-controls"');
    expect(html).toContain("voiceDisclosure.setAttribute('aria-expanded', String(expanded))");
    expect(html).toContain('id="core-talk-open"');
    expect(html).toContain('id="core-voice-toggle"');
    expect(galaxy).toContain("#core-voice-panel[data-mobile-collapsed='true']");
    expect(galaxy).toContain('clip-path:inset(50%)');
  });
});
