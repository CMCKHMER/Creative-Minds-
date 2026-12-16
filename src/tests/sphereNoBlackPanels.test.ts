import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

/**
 * The live sphere's floating shells must remain transparent and avoid
 * backdrop sampling. Phase 2 adds one deliberate, restrained child card with
 * its own non-blurred translucent fill; the underlying shell stays clear so
 * there is no full-width opaque panel over the canvas.
 */
describe('no black panels over the sphere', () => {
  it('keeps the floating shell transparent and free of backdrop sampling', () => {
    const block = /#panel,\s*#panel\.glass,[^{]+\{([^}]*)\}/.exec(spherePage)?.[1] ?? '';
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
      expect(block, decl).toContain(decl);
    }
  });

  it('strips the panel brackets but permits a marble face on individual links', () => {
    // .glass stamps two corner brackets through ::before/::after.
    expect(spherePage).toContain('#panel::before,');
    expect(spherePage).toContain('content: none !important;');
    expect(spherePage).toMatch(/#panel \.mods li \{[^}]*background: var\(--cmc-marble-face\)/);
    expect(spherePage).toMatch(/#panel \.btn-primary \{[^}]*color: var\(--cmc-primary-ink\)/);
  });

  it('shows one holographic child card inside the transparent panel shell', () => {
    expect(spherePage).toContain('var PANEL_SHOWN = true;');
    expect(spherePage).toContain('if (!PANEL_SHOWN) open = false;');
    expect(spherePage).toContain('.destination-card{');
    expect(spherePage).toContain('background:linear-gradient(145deg,rgba(5,16,34,.94)');
    expect(spherePage).toContain('backdrop-filter: none !important');
    expect(spherePage).not.toContain('#panel,\n#tooltip,\n.panel {\n  display: none !important;\n}');
  });

  it('pins a card on node activation and leaves navigation to its Explore action', () => {
    expect(spherePage).toContain('if (hovered.node >= 0) { focusNode(hovered.node, hovered.sat); return; }');
    expect(spherePage).toContain('function enterSection(i)');
    expect(spherePage).toContain("if (route) { navigateToRoute(route); return; }");
  });
});
