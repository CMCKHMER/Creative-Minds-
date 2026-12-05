import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Desktop navbar declutter guard. The top bar sits between the Menu button +
 * brand on the left and the theme toggle / Demo / user pill on the right, so
 * the primary <nav> is hard-capped at FOUR links — anything more overlaps the
 * logo at a 1280px viewport (the "cluttered navbar" regression). Every other
 * destination lives in the Quick Links drawer, the mobile menu, or the footer.
 *
 * This test reads the Navbar source so the cap cannot be silently exceeded by
 * adding "just one more link" later.
 */

const NAVBAR_SRC = readFileSync(
  resolve(process.cwd(), join('src', 'components', 'Navbar.tsx')),
  'utf8',
);

/** Links allowed in the desktop primary nav, in display order. */
const THEME_CSS = readFileSync(resolve(process.cwd(), join('src', 'holographic-theme.css')), 'utf8');

const ALLOWED_PRIMARY_HREFS = [
  '#toefl-junior-assessments',
  '#toefl-ibt-mock',
  '#games',
  '#brain-lounge',
];

function primaryNavBlock(): string {
  const start = NAVBAR_SRC.indexOf('aria-label="Primary"');
  expect(start, 'desktop primary <nav> must exist in Navbar.tsx').toBeGreaterThan(-1);
  const end = NAVBAR_SRC.indexOf('</nav>', start);
  expect(end, 'primary <nav> block must be closed').toBeGreaterThan(start);
  return NAVBAR_SRC.slice(start, end);
}

describe('desktop primary navbar stays decluttered', () => {
  const nav = primaryNavBlock();
  const hrefs = [...nav.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);

  it('contains exactly the four approved primary links, in order', () => {
    expect(hrefs).toEqual(ALLOWED_PRIMARY_HREFS);
  });

  it('never grows past four links', () => {
    expect(hrefs.length).toBeLessThanOrEqual(4);
  });

  it('keeps primary destinations visible in a scrollable row on narrow headers', () => {
    expect(THEME_CSS).toMatch(/\.cmc-nav-primary\s*\{[^}]*display:\s*flex;[^}]*overflow-x:\s*auto;/s);
    expect(THEME_CSS).toMatch(/@container cmc-header \(min-width: 1100px\)[\s\S]*?\.cmc-nav-primary\s*\{[^}]*overflow:\s*visible;/);
    expect(THEME_CSS).not.toMatch(/\.cmc-nav-primary\s*\{\s*display:\s*none/);
  });

  it('every primary link uses the shared cmc-nav-link style', () => {
    const linkCount = (nav.match(/className="cmc-nav-link"/g) ?? []).length;
    expect(linkCount).toBe(hrefs.length);
  });

  it('Features and FAQ stay reachable elsewhere (footer / mobile menu)', () => {
    expect(NAVBAR_SRC).toContain('href="#features"'); // mobile menu keeps it
    expect(NAVBAR_SRC).toContain('href="#faq"'); // mobile menu keeps it
  });

  it('keeps the narrow-screen signup control compact and accessible', () => {
    expect(NAVBAR_SRC).toContain('className="cmc-btn-primary cmc-nav-signup');
    expect(NAVBAR_SRC).toContain('aria-label="Sign up free"');
    expect(THEME_CSS).toContain('@media (max-width: 400px)');
    expect(THEME_CSS).toContain('.cmc-nav .cmc-nav-signup > span { display: none; }');
  });

  it('wraps action rows and gives shared controls rounded depth without blur', () => {
    expect(THEME_CSS).toContain('.cmc-app :is(.cmc-hero-actions, .cmc-page-bar-steps');
    expect(THEME_CSS).toContain('flex-wrap: wrap;');
    expect(THEME_CSS).toContain('border-radius: var(--cmc-pill) !important;');
    expect(THEME_CSS).toContain('backdrop-filter: none !important;');
  });
});
