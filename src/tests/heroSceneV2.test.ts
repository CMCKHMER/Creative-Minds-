// The hero depth stage (HeroSceneV2).
//
// The hero's DOM is pinned by three other test files, so the scene lives in its
// own component that only *adds* a layer behind the existing content. These
// tests hold the parts that would be invisible in a screenshot if they broke:
// the depth ordering, the motion gates, and the promise that nobody's click is
// swallowed by the drag affordance.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { SCENE_DEPTHS, SCENE_PROPS, sceneSupported } from '../components/HeroSceneV2';

const read = (p: string) => readFileSync(resolve(process.cwd(), p), 'utf8');
const scene = read('src/components/HeroSceneV2.tsx');
const hero = read('src/components/Hero.tsx');
const css = read('src/glass.css');

/** The scene's own block in glass.css, so assertions cannot drift into the
 *  neighbouring hero rules. */
const sceneBlock = css.slice(css.indexOf('HERO SCENE V2'), css.indexOf('HERO — the board'));

describe('depth model', () => {
  it('orders the plates far → near so the parallax reads as depth', () => {
    const d = SCENE_DEPTHS;
    expect(d.wash).toBeLessThan(d.ringFar);
    expect(d.ringFar).toBeLessThan(d.orbMid);
    expect(d.orbMid).toBeLessThan(d.slab);
    expect(d.slab).toBeLessThan(d.orbNear);
  });

  it('keeps every depth positive and the nearest one modest', () => {
    for (const v of Object.values(SCENE_DEPTHS)) expect(v).toBeGreaterThan(0);
    // A near plate above ~2x travel would swing out of the composition.
    expect(SCENE_DEPTHS.orbNear).toBeLessThanOrEqual(2);
  });

  it('publishes every custom property the CSS reads', () => {
    for (const prop of Object.values(SCENE_PROPS)) {
      expect(sceneBlock).toContain(prop);
    }
  });

  it('moves each plate by depth * travel, never by a hand-written value', () => {
    expect(sceneBlock).toMatch(/--scene-x[^;]*var\(--travel[^;]*var\(--depth/s);
    expect(scene).toContain("'--depth'");
    expect(scene).toContain("'--travel'");
  });
});

describe('motion gates', () => {
  it('requires a hover-capable fine pointer and no reduced-motion request', () => {
    const fake = (reduced: boolean, hover: boolean) => ({
      matchMedia: (q: string) => ({ matches: q.includes('reduce') ? reduced : hover }),
    }) as unknown as Window;
    expect(sceneSupported(fake(true, true))).toBe(false);
    expect(sceneSupported(fake(false, false))).toBe(false);
    expect(sceneSupported(fake(false, true))).toBe(true);
    expect(sceneSupported(undefined)).toBe(false);
  });

  it('carries a reduced-motion off-switch for the scene and the drag tilt', () => {
    const block = css.slice(css.indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(block).toContain('.cmc-scene,');
    expect(block).toContain('.cmc-scene-spec');
    expect(block).toMatch(/\.cmc-scene-orb\b[^{]*\{[^}]*animation: none/s);
  });

  it('animates transform and opacity only — no layout properties', () => {
    expect(sceneBlock).not.toMatch(/transition:\s*(width|height|top|left|margin|background-position)/);
    // backdrop-filter must be present but never animated (a per-frame blur
    // re-composite is what makes these effects janky on mid-range phones).
    expect(sceneBlock).not.toMatch(/transition:[^;]*backdrop-filter/);
  });

  it('hides the near plates and the light rig on touch-width screens', () => {
    const touch = sceneBlock.slice(sceneBlock.indexOf('@media (max-width: 1023px)'));
    expect(touch).toContain('.cmc-scene-slab');
    expect(touch).toContain('.cmc-scene-orbnear');
    expect(touch).toContain('.cmc-scene-spec');
  });
});

describe('the drag affordance cannot steal a click', () => {
  it('ignores a pointerdown that lands on a control', () => {
    expect(scene).toContain("closest('a, button, input, textarea, select, [role=\"button\"]')");
    // belt and braces: only the primary mouse button starts a drag
    expect(scene).toContain('event.button !== 0');
  });

  it('can never stick: pointerup, pointercancel and Escape all settle it', () => {
    expect(scene).toContain("addEventListener('pointerup', settle)");
    expect(scene).toContain("addEventListener('pointercancel', settle)");
    expect(scene).toContain("event.key === 'Escape'");
  });

  it('suppresses text selection while dragging', () => {
    expect(css).toMatch(/\.cmc-hero\[data-scene-drag\][\s\S]{0,200}user-select: none/);
  });

  it('clears every listener it adds', () => {
    for (const ev of ['pointermove', 'pointerleave', 'pointerdown', 'pointerup', 'pointercancel']) {
      expect(scene).toContain(`removeEventListener('${ev}'`);
    }
    expect(scene).toContain("removeEventListener('keydown'");
  });
});

describe('layering', () => {
  it('paints above the backdrop photo but below the frosted pane', () => {
    // .cmc-hero-art is a stacking context at z -3, so the scene must be
    // positive inside it; a negative z would hide it behind the photo.
    expect(sceneBlock).toMatch(/\.cmc-scene \{[\s\S]*?z-index: 1;/);
    expect(sceneBlock).not.toMatch(/\.cmc-scene \{[\s\S]*?z-index: -2/);
  });

  it('does not create an isolation context that would trap the plates', () => {
    const root = sceneBlock.slice(sceneBlock.indexOf('.cmc-scene {'), sceneBlock.indexOf('.cmc-scene-layer {'));
    expect(root).not.toContain('isolation: isolate');
  });

  it('is mounted inside the hero art layer, once', () => {
    expect(hero.match(/<HeroSceneV2 \/>/g)?.length).toBe(1);
    expect(hero).toMatch(/cmc-hero-art[\s\S]{0,900}<HeroSceneV2 \/>[\s\S]{0,80}<\/div>/);
  });

  it('is decorative: aria-hidden, pointer-events none', () => {
    expect(scene).toContain('className="cmc-scene" aria-hidden="true"');
    expect(sceneBlock).toMatch(/\.cmc-scene \{[\s\S]*?pointer-events: none/);
  });
});

describe('compositing cost', () => {
  // Measured in headless Chromium with software rasterisation (worst case):
  //   blend modes + large blur() filters   → median 100 ms/frame
  //   after removing both                  → median  67 ms/frame
  //   pane backdrop-filter on/off          → 50/33 ms, scene present or not
  // i.e. this scene adds no measurable frame cost once it stops asking the
  // compositor to read back and re-blur moving layers.
  it('never uses mix-blend-mode on a moving layer', () => {
    expect(sceneBlock).not.toContain('mix-blend-mode');
  });

  it('does not blur() a moving element', () => {
    // Look at each declaration block that carries motion, and assert the same
    // block does not also carry a filter: blur().
    // Strip comments first: the rule that documents *why* blur() was removed
    // would otherwise match the very pattern this test forbids.
    const code = sceneBlock.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = code.match(/\{[^{}]*\}/g) ?? [];
    const moving = blocks.filter((b) => /(animation|translate|transform)\s*:/.test(b));
    expect(moving.length).toBeGreaterThan(0); // guard: the matcher really works
    for (const b of moving) expect(b).not.toMatch(/filter:\s*blur/);
  });

  it('drifts the wash by transform only — no scale re-rasterisation', () => {
    const drift = sceneBlock.slice(sceneBlock.indexOf('@keyframes cmc-blob-drift'));
    expect(drift.slice(0, 260)).not.toContain('scale(');
  });
});

describe('the pinned hero contracts are untouched', () => {
  it('still has exactly one magnetic-tilt CTA', () => {
    expect(hero.match(/cmc-tilt/g)?.length).toBe(1);
  });

  it('still has exactly two bookshelf buttons and one Soon chip', () => {
    expect(hero.match(/className="cmc-hero-shelf"/g)?.length).toBe(2);
    expect(hero.match(/>\s*Soon\s*</g)?.length).toBe(1);
  });

  it('keeps hero copy as solid text with no particle canvas', () => {
    expect(hero).toContain('className="cmc-title"');
    expect(hero).not.toContain('useTitleParticles');
    expect(hero).not.toContain('cmc-title-canvas');
  });
});
