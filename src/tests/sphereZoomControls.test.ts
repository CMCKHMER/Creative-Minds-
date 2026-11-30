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

  it('keeps back-hemisphere node labels out of the sphere and removes their black panels', () => {
    expect(spherePage).toContain('var surfaceVisibility = smoothstep(0.04, 0.26, d.facing);');
    expect(spherePage).toContain('surfaceVisibility > 0.28');
    expect(spherePage).toContain('background:transparent;');
    expect(spherePage).not.toContain('background:rgba(4,12,28,.76)');
    expect(spherePage).toContain('background:color-mix(in srgb,currentColor 22%,rgba(28,68,96,.3))');
    expect(spherePage).toContain('background:rgba(14,38,62,.42)');
    expect(spherePage).not.toContain('background:rgba(4,12,28,.82)');
  });

  it('returns to the floating home orbit on page selection and adds a restrained idle swivel', () => {
    expect(spherePage).toContain('function returnToRestingOrbit()');
    expect(spherePage).toContain('returnToRestingOrbit();');
    expect(spherePage).toContain('toYaw: view.yaw + wrapAngle(0.42 - view.yaw)');
    expect(spherePage).toContain('view.swivelAmt = damp(');
    expect(spherePage).toContain('Math.sin(time * 0.42) * 0.06 * swivel');
    expect(spherePage).toContain('uExposure: { value: 1.04 }');
    expect(spherePage).toContain('pow(max(bloom,0.0),vec3(2.2))*1.05');
  });

  it('makes zoom-in a deliberate HUD action and keeps mouse-wheel movement from zooming accidentally', () => {
    const wheelHandler = spherePage.match(/canvas\.addEventListener\('wheel',[\s\S]*?\{ passive: false \}\);/);
    expect(wheelHandler?.[0]).toContain('e.preventDefault()');
    expect(wheelHandler?.[0]).not.toContain('distTarget');
    expect(wheelHandler?.[0]).toContain("classList.contains('embedded')");
    expect(wheelHandler?.[0]).toContain("type: 'cmc-holo-wheel'");
    expect(wheelHandler?.[0]).toContain('deltaY: e.deltaY');
    expect(spherePage).toContain("view.distTarget * (direction > 0 ? 1 / 1.22 : 1.22)");
  });

  it('maps embedded touch swipes to page scrolling or sphere rotation and keeps pinch zoom', () => {
    expect(spherePage).toContain("touchMode = Math.abs(totalY) > Math.abs(totalX) * 1.15 ? 'scroll' : 'rotate'");
    expect(spherePage).toContain("type: 'cmc-holo-scroll'");
    expect(spherePage).toContain("touchMode === 'scroll'");
    expect(spherePage).toContain('pointers.size === 2');
  });
});
