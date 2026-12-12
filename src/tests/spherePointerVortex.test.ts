import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const spherePage = readFileSync('public/hologram-navigation.html', 'utf8');
const directory = readFileSync('src/components/SectionDirectory.tsx', 'utf8');

describe('immersive sphere vortex and pointer response', () => {
  it('keeps the twin spiral galaxies in continuous counter-rotating motion', () => {
    expect(spherePage).toContain("'q=rotateSky(q,uTime*uSpin);'");
    expect(spherePage).toContain('spin: 0.12');
    expect(spherePage).toContain('spin: -0.08');
    expect(spherePage).toContain('skyBodies.forEach(function (body) { body.mesh.material.uniforms.uTime.value = skyTime; });');
  });

  it('forwards only normalized, non-touch host pointer motion to the embedded sphere', () => {
    expect(directory).toContain("type: 'cmc-holo-pointer'");
    expect(directory).toContain("event.pointerType === 'touch'");
    expect(directory).toContain('event.clientX / window.innerWidth * 2 - 1');
    expect(directory).toContain("window.addEventListener('pointermove', followPointer");
    expect(spherePage).toContain("message.type !== 'cmc-holo-pointer'");
    expect(spherePage).toContain('event.source !== window.parent');
    expect(spherePage).toContain('document.documentElement.classList.contains(\'embedded\')');
  });

  it('eases the camera and hologram toward the cursor without overriding drag or reduced-motion behavior', () => {
    expect(spherePage).toContain('var follow = parallax && !view.dragging && focus.node < 0 && !camAnim && !REDUCED;');
    expect(spherePage).toContain('view.parX = damp(view.parX, tx * 0.26, 1.55, dt)');
    expect(spherePage).toContain('view.followYaw = damp(view.followYaw, follow ? tx * 0.085 : 0, 1.15, dt)');
    expect(spherePage).toContain('view.followPitch = damp(view.followPitch, follow ? -ty * 0.055 : 0, 1.15, dt)');
    expect(spherePage).toContain('view.followRoll + Math.sin(time * 0.27 + 1.2)');
  });

  it('adds slow 360-degree orbiting lights around category planets while keeping their labels separate', () => {
    expect(spherePage).toContain('orbitRing = new THREE.Mesh(torusGeo(0.205, 0.0045), orbitRingMat)');
    expect(spherePage).toContain('n.orbit.rotateZ((REDUCED ? 0 : time * (0.19 + (i % 3) * 0.018)) + n.orbitPhase)');
    expect(spherePage).toContain('n.orbitLight.position.set(0.205, 0, 0.012)');
    expect(spherePage).toContain("el.className = 'node-label'");
    expect(spherePage).toContain("d.el.style.transform = 'translate3d('");
  });

  it('disperses galaxy stars around the live pointer while leaving the spiral gas intact', () => {
    expect(spherePage).toContain('function updateGalaxyPointer(dt)');
    expect(spherePage).toContain('galaxyPointerRaycaster.intersectObject(body.mesh, false)[0]');
    expect(spherePage).toContain('uniforms.uPointerActive.value = damp');
    expect(spherePage).toContain('vec2 starQ=q-normalize(away+vec2(0.00001))*scatter');
    expect(spherePage).toContain('float knot=arms*lanes*cloud*fade;');
    expect(spherePage).toContain('!REDUCED && mouse.ndc.x > -1.5');
    expect(spherePage).toContain('pointsMaterial(0, 1, true, false, true)');
    expect(spherePage).toContain('clip.xy+=normalize(away+vec2(0.00001))*disperse*0.27*clip.w');
    expect(spherePage).toContain('uPointerActive.value = damp(stars.material.uniforms.uPointerActive.value, starDisperseTarget, 7.2, dt)');
  });
});
