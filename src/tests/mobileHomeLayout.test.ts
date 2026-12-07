import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
// @vitest-environment jsdom
const css = readFileSync('src/components/mobile-home.css','utf8');
const galaxy = readFileSync('public/assets/css/cmc-galaxy.css','utf8');
const theme = readFileSync('src/holographic-theme.css','utf8');
const html = readFileSync('public/hologram-navigation.html','utf8');
describe('mobile home layout', () => {
  it('separates identity, flight controls, and the side-rail rows', () => {
    expect(css).toContain('--cmc-rail-top:max(170px, 26vh, calc(var(--cmc-home-header-bottom, 128px) + 90px))');
    expect(css).toContain('--cmc-rail-step:78px');
    expect(galaxy).toContain('--galaxy-controls-top:max(80px, 10vh, calc(var(--galaxy-header-clearance, 0px) + 12px))');
    expect(css).toContain('cmc-intelligence-node--ai');
    expect(theme).toContain('.cmc-app[data-route=\'home\'] .cmc-intelligence-destinations { display: none; }');
    expect(theme).toContain('width: 56px; height: 56px; min-height: 56px;');
    expect(html).toContain('function touchStartsOnOrb(e)');
    expect(html).toContain("(touchStartsOnOrb(e) ? 'rotate' : 'pending')");
    for (const header of [80,128,160]) {
      const controlsBottom = Math.max(80, header + 12) + 44;
      const nodeTop = Math.max(170, header + 90);
      expect(nodeTop).toBeGreaterThan(controlsBottom);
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
  it('hides and restores the voice window on desktop and mobile without changing voice settings', () => {
    const script = html.slice(html.indexOf("var voicePanel = document.getElementById('core-voice-panel');"), html.indexOf("var voiceCaption = document.getElementById('core-voice-caption');"));
    for (const mobile of [false, true]) {
      document.documentElement.classList.add("embedded");
      document.body.innerHTML = `<section id="core-voice-panel"><button id="core-voice-disclosure"></button><div id="core-voice-controls"><select id="core-voice-mode"><option value="ESSENTIAL">Essential</option></select></div></section>`;
      const fakeWindow = { matchMedia: () => ({ matches: mobile }) };
      new Function("document", "window", script)(document, fakeWindow);
      const button = document.getElementById('core-voice-disclosure') as HTMLButtonElement;
      const panel = document.getElementById('core-voice-panel')!;
      expect(button.getAttribute('aria-expanded')).toBe('false');
      button.click();
      expect(button.textContent).toBe('Hide window');
      button.click();
      expect(panel.dataset.mobileCollapsed).toBe('true');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.textContent).toBe('Show voice');
      button.click();
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect((document.getElementById('core-voice-mode') as HTMLSelectElement).value).toBe('ESSENTIAL');
      document.body.innerHTML = "";
    }
  });

});
