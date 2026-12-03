// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const worldScript = readFileSync('public/assets/js/cmc-galaxy-worlds.js', 'utf8');
const page = readFileSync('public/hologram-navigation.html', 'utf8');
const context = { document, window: {} as { CMCGalaxy: { orbitBearing: (ring: string, initial: number, seconds: number) => number; orbitPoint: (frame: {x: number; y: number; rx: number; ry: number}, ring: string, degrees: number) => {x: number; y: number} } } };
runInNewContext(worldScript, context);
const galaxy = context.window.CMCGalaxy;

describe('slow galaxy orbits', () => {
  it('moves worlds along the same ellipse while preserving their relative bearings', () => {
    const frame = { x: 400, y: 300, rx: 300, ry: 160 };
    for (const ring of ['inner', 'mid', 'outer']) {
      const start = galaxy.orbitBearing(ring, 25, 0);
      const end = galaxy.orbitBearing(ring, 25, 60);
      expect(end).toBeGreaterThan(start);
      expect(end - start).toBeLessThan(40);
      expect(galaxy.orbitPoint(frame, ring, end)).not.toEqual(galaxy.orbitPoint(frame, ring, start));
      expect(galaxy.orbitBearing(ring, 65, 60) - end).toBeCloseTo(40);
    }
  });
  it('pauses when hidden, reduced motion is requested, or a target is being used', () => {
    expect(page).toContain('advanceGalaxyOrbits(t, expanded)');
    for (const condition of ['!expanded', 'REDUCED', 'document.hidden', 'activeDialogue', 'openArtifact', 'selectedWorld', "galaxyMap.matches(':hover')", 'galaxyMap.contains(document.activeElement)']) expect(page).toContain(condition);
    expect(page).toContain('positionInOrbit(entry.home, point, w.depth');
    expect(page).toContain('entry.link.style.transform = position');
  });
});
