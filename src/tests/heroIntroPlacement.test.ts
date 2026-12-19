import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JSDOM } from 'jsdom';

const html = readFileSync(resolve(process.cwd(), 'public/hologram-navigation.html'), 'utf8');
const css = readFileSync(resolve(process.cwd(), 'public/assets/css/cmc-galaxy.css'), 'utf8');

function getIntroDocument() {
  const start = html.indexOf('<aside id="cmc-home-intro"');
  const end = html.indexOf('</aside>', start) + '</aside>'.length;
  if (start < 0 || end < '</aside>'.length) throw new Error('Hero intro markup is missing');
  return new JSDOM(`<body>${html.slice(start, end)}</body>`).window.document;
}

describe('hologram hero introduction', () => {
  it('renders the welcome copy in the hero directly below the Explore Galaxy controls', () => {
    const flight = html.indexOf('<div id="galaxy-flight"');
    const intro = html.indexOf('<aside id="cmc-home-intro"');
    const core = html.indexOf('<a id="galaxy-core"');
    expect(flight).toBeGreaterThanOrEqual(0);
    expect(intro).toBeGreaterThan(flight);
    expect(intro).toBeLessThan(core);

    const document = getIntroDocument();
    expect(document.querySelector('aside[aria-labelledby="cmc-home-intro-title"]')).toBeTruthy();
    expect(document.querySelector('#cmc-home-intro-title')?.textContent).toContain('Welcome to Creative Minds');
    expect(document.querySelector('.cmc-home-intro__tagline')?.textContent).toContain('Explore. Discover. Learn. Create.');
  });

  it('keeps mission information keyboard-disclosable and the start action connected to Explore Galaxy', () => {
    const document = getIntroDocument();
    const details = document.querySelector<HTMLDetailsElement>('.cmc-home-intro__mission');
    expect(details).toBeTruthy();
    expect(details?.querySelector('summary')?.textContent).toContain('Discover our mission');
    expect(details?.querySelectorAll('li')).toHaveLength(6);
    expect(details?.textContent).toContain('Teachers can access');
    expect(document.querySelector<HTMLButtonElement>('#cmc-home-intro-start')?.textContent).toContain('Start exploring');
    expect(html).toContain("homeIntroStart.addEventListener('click', function () { galaxyToggle.click(); });");
  });

  it('uses the open left wing, bounded scrolling, pass-through scene interaction, responsive rules, and reduced motion', () => {
    expect(css).toContain('#cmc-home-intro {\n  position: absolute;\n  z-index: 14;');
    expect(css).toContain('top: calc(var(--galaxy-controls-top, 92px) + 56px)');
    expect(css).toContain('left: clamp(18px, 3vw, 44px)');
    expect(css).toContain('max-height: min(410px');
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('.cmc-home-intro__mission summary');
    expect(css).toContain('@media (max-width: 1100px)');
    expect(css).toContain('@media (max-width: 699px)');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('html.light .cmc-home-intro');
    expect(css).toContain('html.galaxy-exploring #cmc-home-intro');
  });
});
