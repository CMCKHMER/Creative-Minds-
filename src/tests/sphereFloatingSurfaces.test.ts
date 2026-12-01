import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';

const theme = readFileSync('src/holographic-theme.css', 'utf8');

/**
 * The home page renders an overlay *on top of* the sphere iframe
 * (`IntelligenceOverlay`, z-index 1) plus the news chip (z-index 35). Every
 * element in those layers floats directly on the live canvas, so a background
 * fill there is a black box on the globe.
 *
 * Four of them kept a plate for a long time and were reported repeatedly —
 * each time because a rule *further down the file* re-added the fill with
 * `!important`, beating the transparency that looked correct higher up:
 *
 *   .cmc-intelligence-node      five pathway shortcuts (radial 52%, then a
 *                               96%-opaque `!important` gradient)
 *   .cmc-intelligence-identity  the "THE EDUCATION INTERNET" block (95%)
 *   .cmc-intelligence-module    the two floating orbit modules (98%)
 *   .cmc-news-earth-launch__meta  the "N LIVE STORIES" chip (82% + blur)
 *
 * These assertions read the *winning* declaration, so they catch exactly that
 * regression: a new opaque fill added anywhere below these rules fails here.
 */
const FLOATING = [
  '.cmc-intelligence-node',
  '.cmc-intelligence-identity',
  '.cmc-intelligence-module',
  '.cmc-news-earth-launch__meta',
];

const FILL_PROPS = new Set(['background', 'background-image', 'background-color']);
const PAINTLESS = /^(none|transparent|initial|unset)$/i;

/**
 * The declaration that wins for `props` on `selector`, in document order.
 * Interaction states and children are skipped — the resting surface is what
 * shows over the globe. `light` restricts to `html.light` rules.
 */
function winner(selector: string, props: Set<string>, light = false): string | null {
  const root = postcss.parse(theme);
  let value: string | null = null;
  root.walkRules((rule) => {
    const selectors = rule.selector.split(',').map((s) => s.trim().replace(/\s+/g, ' '));
    const hit = selectors.some((sel) => {
      if (!sel.includes(selector)) return false;
      // Skip hover/focus, pseudo-elements and descendant children of the element.
      if (/:(hover|focus|focus-visible)/.test(sel)) return false;
      if (/::/.test(sel)) return false;
      const tail = sel.slice(sel.indexOf(selector) + selector.length);
      if (/^[_-]/.test(tail)) return false; // __icon, __label …
      if (/^[\s>+~]/.test(tail) && !/^[\s>+~]*(:active|$)/.test(tail)) return false;
      if (light && !sel.startsWith('html.light')) return false;
      if (!light && sel.startsWith('html.light')) return false;
      return true;
    });
    if (!hit) return;
    rule.nodes.forEach((node) => {
      if (node.type !== 'decl' || !props.has(node.prop)) return;
      value = node.value.trim();
    });
  });
  return value;
}

describe('surfaces that float on the sphere paint no plate', () => {
  for (const selector of FLOATING) {
    it(`${selector} has no background fill`, () => {
      const bg = winner(selector, FILL_PROPS);
      expect(bg, `${selector} has no background rule at all`).not.toBeNull();
      expect(bg, `${selector} background`).toMatch(PAINTLESS);
    });

    it(`${selector} has no panel shadow or blur`, () => {
      const shadow = winner(selector, new Set(['box-shadow']));
      if (shadow) expect(shadow, `${selector} box-shadow`).toMatch(PAINTLESS);
      const blur = winner(selector, new Set(['backdrop-filter', '-webkit-backdrop-filter']));
      if (blur) expect(blur, `${selector} backdrop-filter`).toMatch(PAINTLESS);
    });

    it(`${selector} stays fill-free in light mode too`, () => {
      // An opaque WHITE plate is as much a box over the globe as a dark one.
      const bg = winner(selector, FILL_PROPS, true);
      if (bg) expect(bg, `${selector} light background`).toMatch(PAINTLESS);
    });
  }

  it('keeps the plate where the same class sits on a page instead of the sphere', () => {
    // The network hub and quick drawer live inside a page; a readable card
    // there is correct and must not be stripped along with the sphere overlays.
    const hub = winner('.cmc-network-hub__node', FILL_PROPS);
    expect(hub).toContain('linear-gradient');
  });
});
