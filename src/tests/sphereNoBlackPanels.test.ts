import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

/**
 * The sphere is a full-viewport `<canvas>`. The category panel (`#panel`) and
 * the hover tooltip (`#tooltip`) used to be dark glass cards floating over it
 * — a black box on the globe whenever a node was clicked or hovered. They are
 * now hidden outright, and every other glass surface over the scene (brand,
 * status chips, search, hints, legend, zoom, reset, toast, crumbs, labels) is
 * made transparent, so the sphere shows through with no dark plate. Clicking a
 * node navigates straight to its section (see `handleClick`), so hiding the
 * panel loses no navigation.
 */
describe('no black panels over the sphere', () => {
  it('hides the category panel and the hover tooltip', () => {
    expect(spherePage).toContain('#panel,\n#tooltip,\n.panel {\n  display: none !important;\n}');
  });

  it('keeps every glass surface over the scene transparent', () => {
    // The shared .glass utility still paints a dark fill + blur, but the
    // override block strips it from everything drawn over the sphere.
    expect(spherePage).toContain('background: transparent !important;');
    expect(spherePage).toContain('backdrop-filter: none !important;');
    expect(spherePage).toContain('box-shadow: none !important;');
    // The corner brackets the .glass plate stamps are removed too.
    expect(spherePage).toContain('content: none !important;');
  });

  it('navigates straight to the section on a node click, so the hidden panel is not needed', () => {
    expect(spherePage).toContain('if (hit && hit.route) { navigateToRoute(hit.route); return; }');
  });

  it('never tells the host a hidden panel is open', () => {
    // The host raises this iframe above its own chrome and fades its overlay
    // when a panel opens. With the panel hidden, that would blank the home
    // page for a panel nobody can see, so the state is pinned closed.
    expect(spherePage).toContain('var PANEL_SHOWN = false;');
    expect(spherePage).toContain('if (!PANEL_SHOWN) open = false;');
    // The message itself is still sent, so the host can clear stale state.
    expect(spherePage).toContain("type: 'cmc-holo-panel', open: !!open");
  });
});
