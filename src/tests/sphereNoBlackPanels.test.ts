import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

/**
 * The sphere is a full-viewport `<canvas>`. Two cards float directly on it:
 * the hover tooltip (`#tooltip`) and the category panel (`#panel`) — the card
 * grid of that section's pages. Both used to be dark glass, which read as a
 * black box on the globe.
 *
 * They are now *transparent*: no fill, no blur, no shadow, no border, no
 * corner brackets — only their lettering touches the scene, with the same
 * tight halo the node labels use. This is pinned here because every earlier
 * attempt at "remove the dark glass" was undone by a rule further down the
 * cascade putting the fill back.
 */
describe('no black panels over the sphere', () => {
  it('paints no fill, blur, shadow, border or filter on either card', () => {
    const block = spherePage.slice(spherePage.indexOf('the two cards over the sphere are TRANSPARENT'));
    expect(block).not.toBe('');
    for (const decl of [
      'background: none !important',
      'background-color: transparent !important',
      'background-image: none !important',
      '-webkit-backdrop-filter: none !important',
      'backdrop-filter: none !important',
      'border: 0 !important',
      'box-shadow: none !important',
      'filter: none !important',
    ]) {
      expect(spherePage, decl).toContain(decl);
    }
  });

  it('strips the corner brackets and the smaller tinted surfaces inside the panel', () => {
    // .glass stamps two corner brackets through ::before/::after.
    expect(spherePage).toContain('#panel::before,');
    expect(spherePage).toContain('content: none !important;');
    // The stats, icon tile, buttons and close key each carried their own tint.
    expect(spherePage).toContain('#panel .stat,');
    expect(spherePage).toContain('#panel .btn-primary {');
    // The solid blue primary button becomes lettering with a hairline.
    expect(spherePage).toContain('color: #eaf9ff !important;');
  });

  it('keeps the panel shown, but only transparently', () => {
    // The panel is a real overlay surface again (not display:none), so the host
    // is told when it opens; flip PANEL_SHOWN to hide it for good.
    expect(spherePage).toContain('var PANEL_SHOWN = true;');
    expect(spherePage).toContain('if (!PANEL_SHOWN) open = false;');
    expect(spherePage).not.toContain('#panel,\n#tooltip,\n.panel {\n  display: none !important;\n}');
  });

  it('navigates straight to the section on a node click', () => {
    expect(spherePage).toContain('if (hit && hit.route) { navigateToRoute(hit.route); return; }');
  });
});
