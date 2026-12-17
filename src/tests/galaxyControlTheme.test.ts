import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('public/assets/css/cmc-galaxy.css', 'utf8');
const worldExplorerCss = readFileSync('src/components/WorldExplorer.css', 'utf8');

describe('galaxy controls in light mode', () => {
  it('keeps Worlds, Explore galaxy, and Flight log controls on white surfaces', () => {
    const lightControls = css.slice(css.lastIndexOf('/* Keep the Worlds destinations'));
    expect(lightControls).toContain('html.light #galaxy-map .cmc-galaxy-link__caption');
    expect(lightControls).toContain('html.light .galaxy-rings button');
    expect(lightControls).toContain('html.light .galaxy-flight :is(#galaxy-toggle, #galaxy-log > summary)');
    expect(lightControls).toContain('background: linear-gradient(180deg, #ffffff, #edf4fb)');
    expect(lightControls).toContain('background: linear-gradient(180deg, #ffffff, #f1f6fc)');
  });

  it('preserves a readable dark label color and white hover surface', () => {
    const lightControls = css.slice(css.lastIndexOf('/* Keep the Worlds destinations'));
    expect(lightControls).toContain('color: #142b49');
    expect(lightControls).toContain('html.light .galaxy-flight :is(#galaxy-toggle, #galaxy-log > summary):hover');
    expect(lightControls).toContain('background: linear-gradient(180deg, #ffffff, #e3f1fc)');
  });

  it('gives the lower-left Worlds launcher a white light-theme treatment', () => {
    const lightLauncher = worldExplorerCss.slice(worldExplorerCss.lastIndexOf('/* Light-theme counterpart'));
    expect(lightLauncher).toContain('html.light .cmc-world-explorer-launch');
    expect(lightLauncher).toContain('background: linear-gradient(145deg, #ffffff, #e7f2fc)');
    expect(lightLauncher).toContain('html.light .cmc-world-explorer-launch__hole');
    expect(lightLauncher).toContain('html.light .cmc-world-explorer-launch__caption');
  });
});
