import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const navbar = readFileSync('src/components/Navbar.tsx', 'utf8');
const css = readFileSync('src/components/assessment-orb.css', 'utf8');

/**
 * The round 3D orb in the top bar is the shortcut to the Daily Student
 * Assessment section (#daily-assessment). Pin the link, the round 3D
 * styling, the press states, and the light-mode counterpart so the
 * button can't silently lose its theme or its target.
 */
describe('daily assessment orb button', () => {
  it('links the top-bar orb to #daily-assessment with icon and label', () => {
    expect(navbar).toContain('cmc-assessment-orb');
    expect(navbar).toContain('href="#daily-assessment"');
    expect(navbar).toContain('Daily student assessment');
    expect(navbar).toContain('<ListChecks');
  });

  it('is round and 3D-layered with hover/press states', () => {
    expect(css).toContain('border-radius: 9999px');
    expect(css).toContain('radial-gradient');
    expect(css).toContain('inset 0 2px 3px');
    expect(css).toContain('.cmc-assessment-orb:hover');
    expect(css).toContain('.cmc-assessment-orb:active');
    expect(css).toContain('.cmc-assessment-orb:focus-visible');
  });

  it('has a light-mode counterpart and reduced-motion guard', () => {
    expect(css).toContain('html.light .cmc-assessment-orb');
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
