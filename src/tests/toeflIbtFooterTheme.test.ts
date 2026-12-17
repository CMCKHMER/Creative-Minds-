import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/light-mode-repair.css', 'utf8');

describe('TOEFL iBT page footer theme', () => {
  it('uses the deep-blue assessment palette in dark mode', () => {
    const dark = css.slice(css.indexOf("html:not(.light) body .cmc-app[data-route='toefl-ibt-mock'] > footer.cmc-network-footer"));
    expect(dark).toContain('background: linear-gradient(180deg, rgba(4, 16, 34, .98), rgba(3, 9, 22, .99)) !important');
    expect(dark).toContain('color: #edf7ff');
    expect(dark).toContain('cmc-network-hub__node-icon { background: #08182d; }');
  });

  it('uses a pale blue surface and readable ink in light mode', () => {
    const light = css.slice(css.indexOf("html.light body .cmc-app[data-route='toefl-ibt-mock'] > footer.cmc-network-footer"));
    expect(light).toContain('background: linear-gradient(180deg, #f7fbff, #e8f2f9 55%, #f1f7fb) !important');
    expect(light).toContain('color: #19334d');
    expect(light).toContain('.cmc-footer-link-card');
  });
});
