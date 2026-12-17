import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/light-mode-repair.css', 'utf8');
const footerTheme = css.slice(css.lastIndexOf('/* One reliable theme contract for the shared footer on every page route. */'));

describe('shared page footer theme contract', () => {
  it('sets a distinct dark-mode surface and readable copy for every app route', () => {
    expect(footerTheme).toContain('html:not(.light) body .cmc-app > footer.cmc-network-footer');
    expect(footerTheme).toContain('background: linear-gradient(180deg, rgba(5, 13, 29, .98), rgba(3, 8, 20, .99)) !important');
    expect(footerTheme).toContain('color: #edf5ff !important');
    expect(footerTheme).toContain('.cmc-footer-link-card');
  });

  it('sets a distinct light-mode surface and readable copy for every app route', () => {
    expect(footerTheme).toContain('html.light body .cmc-app > footer.cmc-network-footer');
    expect(footerTheme).toContain('background: linear-gradient(180deg, #f6f9fd, #eaf1f8) !important');
    expect(footerTheme).toContain('color: #203752 !important');
    expect(footerTheme).toContain('.cmc-network-hub__node-icon { background: #fff; }');
  });
});
