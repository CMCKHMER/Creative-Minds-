import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/light-mode-repair.css', 'utf8');

describe('Learning Games footer theme', () => {
  it('gives the footer a distinct dark-mode surface over the galaxy', () => {
    const dark = css.slice(css.indexOf('html:not(.light) body .cmc-app[data-route=\'games\'] > footer.cmc-network-footer'));
    expect(dark).toContain('background: linear-gradient(180deg, rgba(5, 14, 31, .97), rgba(2, 7, 18, .99)) !important');
    expect(dark).toContain('color: #edf5ff');
    expect(dark).toContain('cmc-network-hub__node-icon { background: #09162a; }');
  });

  it('switches footer surfaces and text to readable light-mode colors', () => {
    const light = css.slice(css.indexOf("html.light body .cmc-app[data-route='games'] > footer.cmc-network-footer"));
    expect(light).toContain('background: linear-gradient(180deg, #f5f8fc, #eaf1f8) !important');
    expect(light).toContain('color: #16233a');
    expect(light).toContain('cmc-network-hub__node-icon { background: #fff; }');
  });
});
