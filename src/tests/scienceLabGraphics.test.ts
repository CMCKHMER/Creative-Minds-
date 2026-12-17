import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalModel = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');

describe('Science Laboratory graphics upgrades', () => {
  it('uses balanced lighting and a bounded soft-shadow setup with mobile quality tiers', () => {
    expect(labHtml).toContain('new THREE.HemisphereLight(0xf5f8fc, 0x68747d, 0.52)');
    expect(labHtml).toContain('renderer.toneMappingExposure = 0.96');
    expect(labHtml).toContain('THREE.PCFSoftShadowMap');
    expect(labHtml).toContain("level === 'high' ? 1024 : 768");
    expect(labHtml).toContain("level !== 'low'");
    expect(labHtml).toContain("window.matchMedia('(max-width: 720px), (pointer: coarse)')");
  });

  it('reuses a low-cost contact-shadow texture without making its decals selectable', () => {
    expect(labHtml).toContain('const contactShadowMeshes = []');
    expect(labHtml).toContain('new THREE.PlaneGeometry(1, 1)');
    expect(labHtml).toContain('shadow.userData.ignoreRaycast = true');
    expect(labHtml).toContain('root.add(shadow)');
    expect(labHtml).toContain('contactShadowMeshes.forEach(mesh => { mesh.visible = level !== \'low\'; })');
  });

  it('adds subtle surface grain and calmer PBR responses to glass, steel, benches and liquids', () => {
    expect(labHtml).toContain('createFineSurfaceTexture');
    expect(labHtml).toContain('map: labSurfaceTexture');
    expect(labHtml).toContain('map: wallTexture');
    expect(labHtml).toContain('clearcoatRoughness: 0.18');
    expect(labHtml).toContain('metalness: 0.72, roughness: 0.34');
    expect(labHtml).toContain('opacity: 0.72, roughness: 0.16');
    expect(labHtml).toContain('coarseFocus');
    expect(labHtml).toContain('valveKnob');
    expect(labHtml).toContain('frontBullnose');
  });

  it('adds thin borosilicate wall edges and clearer liquid reflections with shared materials', () => {
    expect(labHtml).toContain('borosilicateOuterMaterial = new THREE.MeshPhysicalMaterial');
    expect(labHtml).toContain('borosilicateInnerMaterial = new THREE.MeshPhysicalMaterial');
    expect(labHtml).toContain('radius - 0.0025');
    expect(labHtml).toContain('innerWall.userData.ignoreRaycast = true');
    expect(labHtml).toContain('vessel.liquidMesh.material.opacity = 0.56');
    expect(labHtml).toContain('new THREE.TorusGeometry(topR, 0.0075, 10, 28)');
    expect(labHtml).toContain('clearcoat: 0.62, clearcoatRoughness: 0.14');
    expect(labHtml).toContain('opacity: 0.78');
  });

  it('adds small optical hardware detail without changing the existing microscope interaction', () => {
    expect(labHtml).toContain('const slideClipGeometry = new THREE.BoxGeometry(0.035, 0.006, 0.012)');
    expect(labHtml).toContain('microGroup.add(slideClip)');
    expect(labHtml).toContain("id: 'use_microscope'");
  });

  it('leaves Phase 2B thermal calculations and the five experiments present', () => {
    expect(thermalModel).toContain('WATER_LATENT_HEAT_J_KG');
    for (const id of ['boil_water', 'chemical_indicator', 'weigh_vessel', 'use_microscope', 'inspect_safety']) {
      expect(labHtml).toContain(`id: '${id}'`);
    }
    expect(labHtml).toContain('function pourLiquidBetweenVessels(source, target)');
    expect(labHtml).toContain('function handleViewportTapOrClick(clientX, clientY)');
    expect(labHtml).toContain('raycaster.intersectObjects(state.interactableMeshes, false)');
  });
});
