import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

/** The CSS *declarations* that apply to one selector (comments stripped). */
function rulesFor(selector: string): string {
  const out: string[] = [];
  for (const match of spherePage.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const selectorLine = match[1].split('\n').pop()?.replace(/\/\*.*?\*\//g, '') ?? '';
    if (!selectorLine.includes(selector)) continue;
    out.push(match[2].replace(/\/\*[\s\S]*?\*\//g, ''));
  }
  return out.join('\n');
}

/**
 * The sphere is a full-viewport `<canvas>` with animated content. Any element
 * drawn on top of it that also fades, slides or scales must not use
 * `backdrop-filter`: the browser then has to snapshot that live canvas into a
 * composited layer, and on some GPUs the snapshot paints as an opaque black
 * block over the sphere. This was reported on both desktop and mobile, with the
 * block landing under the node labels.
 *
 * Even static chrome floats over the moving canvas and cannot use blur.
 */
describe('sphere readability over the live canvas', () => {
  it('keeps backdrop-filter off every label that sits on the sphere', () => {
    for (const selector of ['.node-label .nl-name', '.sat-label']) {
      expect(rulesFor(selector), selector).not.toContain('backdrop-filter');
    }
  });

  it('keeps backdrop-filter off the elements that animate over the sphere', () => {
    // The toast fades and slides; the breadcrumb chips fade and shift.
    expect(rulesFor('.toast'), '.toast').not.toContain('backdrop-filter:blur');
    expect(rulesFor('.crumb'), '.crumb').not.toContain('backdrop-filter');
  });

  it('draws category names as bare lettering, with no fill of any kind', () => {
    // The name used to sit on an opaque plate. Then the plate was replaced by an
    // elliptical gradient — which some GPUs rasterised as a solid slab filling
    // the text box, twice over, producing the stepped rectangle reported inside
    // the sphere. The only shape that cannot do that is *no shape*: no
    // background, border, shadow or filter may remain on a label layer, and no
    // layer hint may ask the browser to rasterise one. Legibility is the type.
    const name = rulesFor('.node-label .nl-name');
    expect(name).toContain('background:none');
    expect(name).not.toContain('background:radial-gradient(');
    expect(name).not.toMatch(/background:\s*rgba/);
    expect(name).toContain('text-shadow:');
    // The wrapper must not paint either, and must not create a compositing
    // layer: `will-change: transform` on a flat gradient is exactly how the
    // slab appeared on real GPUs.
    const label = rulesFor('.node-label');
    expect(label).toContain('background:none');
    expect(label).not.toContain('will-change');
    const sat = rulesFor('.sat-label');
    expect(sat).toContain('background:none');
    expect(sat).not.toContain('will-change');
    // No plate colours survive anywhere in the page.
    expect(spherePage).not.toContain('background:rgba(4,12,28,.88)');
    expect(spherePage).not.toContain('background:rgba(4,12,28,.94)');
    expect(spherePage).not.toContain('background:rgba(4,12,28,.82)');
  });

  it('never shows a name from the far side of the sphere, faded or not', () => {
    // The back hemisphere used to be drawn at 22% alpha; behind a plate that
    // was the other half of the rectangle inside the sphere.
    expect(spherePage).toContain('d.surface = smoothstep(-0.06, 0.16, d.facing);');
    expect(spherePage).toContain('var op = !d.nameShown ? 0 : d.surface * d.fade');
    expect(spherePage).toContain('if (!d.behind && d.surface > 0.02) order.push(i);');
  });

  it('keeps the surface particle shell close to the round Core', () => {
    expect(spherePage).toContain('var r = 1.02 + Math.pow(rnd(), 1.6) * 0.06;');
    expect(spherePage).not.toContain('var r = 1.02 + Math.pow(rnd(), 1.6) * 0.5;');
    expect(spherePage).toContain('var HOLO_SURFACE_WARP = 0.012;');
    expect(spherePage).toContain('cu.uDistortion.value = light.warp * HOLO_SURFACE_WARP * .58;');
    expect(spherePage).toContain('h.shell.material.uniforms.uWarp.value = light.warp * HOLO_SURFACE_WARP;');
    expect(spherePage).not.toContain('h.shell.material.uniforms.uWarp.value = light.warp;');
  });

  it('keeps names from stacking on each other', () => {
    // Two overlapping names read as one broken line, so a name that would
    // collide takes a higher slot (or below its star) and is otherwise hidden.
    expect(spherePage).toContain('return pb - pa || priorityB - priorityA || faceB - faceA || a - b;');
    expect(spherePage).toContain("SECTIONS[a].id === 'classroom' ? 1 : 0");
    expect(spherePage).toContain("{ x: d.sx - (tw * 0.5 + gap), y: d.sy, anchor: '-50%' }");
    expect(spherePage).toContain("el.className = 'node-label'; el.dataset.section = sec.id;");
    expect(spherePage).toContain('new Array(nodes.length)');
    expect(spherePage).toContain('if (w >= 700 && radialLength > 1)');
    expect(spherePage).toContain('var step = th + 10;');
    expect(spherePage).toContain('if (clash) continue;');
    expect(spherePage).toContain('if (box.x1 < o.x2 + 12');
  });

  it('keeps selected labels discoverable and wraps them for narrow screens', () => {
    expect(spherePage).toContain("if (d.el.getAttribute('aria-pressed') !== pressed) d.el.setAttribute('aria-pressed', pressed)");
    expect(spherePage).toContain("el.addEventListener('focus', function () { labelFocus = d.i; });");
    expect(spherePage).toContain('if (labelFocus >= 0) hn = labelFocus;');
    expect(spherePage).toContain('var safeEdge = 10;');
    expect(spherePage).toContain('var sceneCenterX = (sceneCenter.x * 0.5 + 0.5) * w');
    expect(spherePage).toContain('if (lightTheme && d.nameShown) op = Math.max(op, d.surface');
    expect(spherePage).toContain('.node-label{max-width:min(72vw,250px);white-space:normal;padding-bottom:8px;text-align:center}');
    expect(spherePage).toContain('-webkit-text-stroke:.45px rgba(2,6,16,.95)');
  });

  it('adds lightweight holographic destination-card styling without canvas blur', () => {
    const card = rulesFor('.destination-card');
    expect(card).toContain('background:linear-gradient(145deg');
    expect(card).toContain('border:1px solid rgba(0,229,255,.48)');
    expect(card).not.toContain('backdrop-filter');
    expect(spherePage).toContain('@keyframes destination-scan');
    expect(spherePage).toContain('@keyframes destination-particle');
    expect(spherePage).toContain('.node-label:focus-visible{outline:2px solid rgba(0,229,255,.82)');
    expect(spherePage).toContain('.experience-link:focus-visible');
    expect(spherePage).toContain('bottom:calc(116px + env(safe-area-inset-bottom))');
    expect(spherePage).toContain('Math.max(126, headerClearance + 18)');
  });

  it('shows orbiting page names only for the category that is lit', () => {
    // Every category's page list used to be drawn at once, which stacked five
    // lists of names on top of each other across the middle of the sphere.
    expect(spherePage).toContain('var hot = d.focus > 0.35, warm = d.hover > 0.35 || hot;');
    expect(spherePage).toContain('var show = !d.behind && ((warm && preview) || hot || sat.search > 0.3)');
  });

  it('keeps a passing hover to a preview of the page names', () => {
    // About CMC has nine pages; a pointer crossing its star used to bring all
    // nine names up at once. A hover previews the first few, a click shows all.
    const cap = Number(/var HOVER_PAGE_PREVIEW = (\d+);/.exec(spherePage)?.[1]);
    expect(cap).toBeGreaterThan(0);
    expect(cap).toBeLessThanOrEqual(5);
    expect(spherePage).toContain('var preview = j < HOVER_PAGE_PREVIEW;');
    // focused categories are never capped
    expect(spherePage).toContain('|| hot ||');
  });

  it('keeps the environment dark instead of lifting it to dusk', () => {
    // The nebula wash was bright enough to look like a lit sky; the vignette
    // and the deck glow were also lifting the room around the sphere.
    expect(spherePage).toContain('vec3 col=vec3(0.002,0.003,0.010)');
    expect(spherePage).toMatch(/var postState = \{[^}]+intro: 1/);
    expect(spherePage).toContain('rgba(2,4,12,.42) 72%,rgba(1,2,8,.82) 100%');
  });

  it('places the deep-sky bodies behind the sphere with viewport-aware anchors', () => {
    expect(spherePage.match(/makeSkyBody\(holeShader,/g)).toHaveLength(3);
    expect(spherePage).toContain('object.visible = expanded ? inRing : !entry.world.expedition;');
    expect(spherePage.match(/makeSkyBody\(galaxyShader,/g)).toHaveLength(2);
    expect(spherePage).toContain('var nearStars = new THREE.Points');
    expect(spherePage).toContain('anchor = IS_NARROW ? style.narrow : style.wide');
    expect(spherePage).toContain('blending: blending, depthWrite: false, depthTest: true');
    expect(spherePage).toContain('float alpha=max(horizon,coverage*uStrength)');
  });

  it('animates the accretion flow and galaxies without moving the reduced-motion sky', () => {
    expect(spherePage).toContain('float flow=phi-uTime*uSpin;');
    expect(spherePage).toContain('q=rotateSky(q,uTime*uSpin);');
    expect(spherePage).toContain('var skyTime = REDUCED ? 0 : time;');
    expect(spherePage).toContain('body.mesh.material.uniforms.uTime.value = skyTime');
  });

  it('keeps the original sphere coloring without changing the render-target format', () => {
    expect(spherePage).not.toContain('satBoost');
    expect(spherePage).toContain('var rtType = THREE.UnsignedByteType, rtSamples = 0;');
  });

  it('never samples the canvas, including under the static chrome', () => {
    const inlineCss = /<style[^>]*>([\s\S]*?)<\/style>/.exec(spherePage)?.[1] ?? '';
    expect(inlineCss).toContain('#app *::after');
    expect(inlineCss).not.toMatch(/backdrop-filter:\s*(?:blur\(|var\()/);
  });

  it('removes the boot layer from the document instead of leaving it faded', () => {
    // A transparent full-screen layer over the canvas is the same hazard.
    expect(spherePage).toContain("bootEl.classList.contains('out')");
    expect(spherePage).toContain('bootEl.parentNode.removeChild(bootEl)');
    expect(spherePage).not.toContain("setTimeout(function () { bootEl.style.display = 'none'; }, 1100)");
  });
});

describe('main orb colour cycle', () => {
  it('rotates white/black, green/teal and orange/red palettes every six seconds', () => {
    expect(spherePage).toContain('ORB_CYCLE_MS = 6000');
    expect(spherePage).toContain('0xf8fafc');
    expect(spherePage).toContain('0x2fe37c');
    expect(spherePage).toContain('0xfb923c');
    expect(spherePage).toContain('tickOrbColors(dt * 1000)');
  });

  it('clears back to the natural colours while a selection is active', () => {
    expect(spherePage).toContain('function orbSelectionActive()');
    expect(spherePage).toContain('applyOrbTheme(); updateEnv(dt)');
  });
});

describe('privileged sector bubble surface', () => {
  it('paints the dark-matter artwork under a scrim, themed for dark and light', () => {
    expect(spherePage).toContain("url('./assets/images/privileged-dark-matter.jpg')");
    expect(spherePage).toContain('html.light #privBubble');
    expect(rulesFor('#privBubble')).not.toContain('backdrop-filter');
  });
});
