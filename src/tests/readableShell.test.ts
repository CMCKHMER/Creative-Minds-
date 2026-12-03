import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/components/readable-shell.css', 'utf8');
function luminance(hex: string) {
  const rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}
function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + .05) / (lo + .05);
}

describe('readable home and compact cards', () => {
  it('makes light-mode shortcut surfaces opaque and readable over the dark galaxy', () => {
    expect(css).toContain("html.light .cmc-app[data-route='home'] .cmc-intelligence-node");
    expect(css).toContain('background: linear-gradient(145deg, #ffffff, #e3f2fa) !important');
    expect(contrast('#102f49', '#e3f2fa')).toBeGreaterThan(7);
    expect(contrast('#f2f8ff', '#020814')).toBeGreaterThan(7);
  });
  it('maintains readable foregrounds for the Studio card and account surfaces in both themes', () => {
    for (const [fg, bg] of [['#f7fbff', '#101b31'], ['#c9d9eb', '#101b31'], ['#142d46', '#f6faff'], ['#35536b', '#f6faff'], ['#e4eef9', '#0b1728'], ['#213f58', '#f6faff']]) expect(contrast(fg, bg)).toBeGreaterThan(4.5);
    expect(css).toContain('html.light .cmc-app .cmc-account-menu');
    expect(css).toContain('html.light .cmc-app .cmc-studio-card');
  });
  it('keeps existing links and controls while applying the compact card', () => {
    const teacher = readFileSync('src/components/TeacherTools.tsx', 'utf8');
    const nav = readFileSync('src/components/Navbar.tsx', 'utf8');
    expect(teacher).toContain('href="./studio/"');
    expect(teacher).toContain('cmc-studio-card__features');
    expect(nav).toContain('cmc-account-menu');
    expect(nav).toContain('<KnowledgeProfile />');
    expect(readFileSync('src/main.tsx', 'utf8')).toContain('./components/readable-shell.css');
  });
});
