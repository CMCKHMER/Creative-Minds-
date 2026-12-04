import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');

describe('sphere zoom controls', () => {
  it('does not abort sphere startup by calling removed legacy boot helpers', () => {
    expect(spherePage).not.toContain('buildFrontDoorChip();');
    expect(spherePage).not.toContain('markSelected(null);');
  });

  it('offers explicit, accessible zoom in and zoom out buttons', () => {
    expect(spherePage).toContain('aria-label="Sphere zoom controls"');
    expect(spherePage).toContain('id="zoomInBtn"');
    expect(spherePage).toContain('aria-label="Zoom in"');
    expect(spherePage).toContain('id="zoomOutBtn"');
    expect(spherePage).toContain('aria-label="Zoom out"');
    expect(spherePage).toContain("$('zoomInBtn').addEventListener('click'");
    expect(spherePage).toContain("$('zoomOutBtn').addEventListener('click'");
  });

  it('loads directly into a pulled-back responsive view and resets to that zoomed-out view', () => {
    expect(spherePage).toContain('DIST_DEFAULT = clamp(Math.max(3.0 / halfH, 2.5 / halfW), 7.2, 8.5)');
    expect(spherePage).toContain('view.dist = view.distTarget = DIST_DEFAULT;');
    expect(spherePage).toContain('toDist: DIST_DEFAULT');
    expect(spherePage).toContain('introT = 1, introScale = 1;');
  });

  it('returns to the floating home orbit on page selection and adds a restrained idle swivel', () => {
    expect(spherePage).toContain('function returnToRestingOrbit()');
    expect(spherePage).toContain('returnToRestingOrbit();');
    expect(spherePage).toContain('toYaw: view.yaw + wrapAngle(0.42 - view.yaw)');
    expect(spherePage).toContain('view.swivelAmt = damp(');
    expect(spherePage).toContain('Math.sin(time * 0.12) * 0.025 * swivel');
    expect(spherePage).toContain('uExposure: { value: 1.04 }');
    expect(spherePage).toContain('pow(max(bloom,0.0),vec3(2.2))*1.05');
  });

  it('makes zoom-in a deliberate HUD action and keeps the inline wheel handler a pure scroll relay', () => {
    // The inline page handler never zooms; the zoom lives in the
    // galaxy-worlds layer pinned below, so the two never both act on one event.
    const wheelHandler = spherePage.match(/canvas\.addEventListener\('wheel',[\s\S]*?\{ passive: false \}\);/);
    expect(wheelHandler?.[0]).toContain('e.preventDefault()');
    expect(wheelHandler?.[0]).not.toContain('distTarget');
    expect(wheelHandler?.[0]).toContain("classList.contains('embedded')");
    expect(wheelHandler?.[0]).toContain("type: 'cmc-holo-wheel'");
    expect(wheelHandler?.[0]).toContain('deltaY: e.deltaY');
    expect(spherePage).toContain("view.distTarget * (direction > 0 ? 1 / 1.22 : 1.22)");
  });

  it('zooms the sphere on mouse wheel through the galaxy-worlds layer and only chains page scroll at the limits', () => {
    // "implement 360 degree rotation using mouse for zoom and maneuver
    // around the sphere" — drag-to-orbit stays the page's own pointer
    // handlers (mouse drag rotates a full 360° around the sphere and tilts
    // pitch toward the poles); this layer adds the missing wheel zoom. It is
    // capture-phase on document so it intercepts canvas wheels before the
    // inline relay handler, drives the page's own stepZoom() pipeline (HUD
    // readout, galaxy reveal and zoom buttons stay in sync), and hands the
    // scroll back to the parent page only once the zoom cannot move further.
    const worlds = readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8');
    const zoomLayer = worlds.match(/document\.addEventListener\('wheel',[\s\S]*?\}, \{ capture: true, passive: false \}\);/);
    expect(zoomLayer?.[0]).toContain('e.target !== canvas');
    expect(zoomLayer?.[0]).toContain('e.stopPropagation()');
    expect(zoomLayer?.[0]).toContain('e.preventDefault()');
    expect(zoomLayer?.[0]).toContain('stepZoom(');
    expect(zoomLayer?.[0]).toContain("type: 'cmc-holo-wheel'");
    expect(zoomLayer?.[0]).toContain("classList.contains('embedded')");
    expect(zoomLayer?.[0]).toContain('deltaY: e.deltaY');
  });

  it('paints TRON Legacy grid accents over the sphere without backdrop-filter', () => {
    // Certain areas only: a perspective neon grid floor fading toward the
    // horizon, thin frame brackets in the viewport corners, and cyan rims on
    // the HUD chips, zoom buttons and legend. Pure gradients + borders — the
    // live-canvas rule (no backdrop-filter over the sphere) still holds, and
    // the flowing animation is off under prefers-reduced-motion.
    const worlds = readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8');
    expect(worlds).toContain('cmcTronGrid');
    expect(worlds).toContain('cmcTronFrame');
    expect(worlds).toContain('perspective(560px) rotateX(62deg)');
    expect(worlds).toContain('aria-hidden');
    expect(worlds).not.toContain('backdrop-filter');
    expect(worlds).toContain('prefers-reduced-motion');
  });

  it('maps embedded touch swipes to page scrolling or sphere rotation and keeps pinch zoom', () => {
    expect(spherePage).toContain("touchMode = Math.abs(totalY) > Math.abs(totalX) * 1.15 ? 'scroll' : 'rotate'");
    expect(spherePage).toContain("type: 'cmc-holo-scroll'");
    expect(spherePage).toContain("touchMode === 'scroll'");
    expect(spherePage).toContain('pointers.size === 2');
  });
});
