import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalModel = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');

describe('Science Laboratory Phase G1 visual upgrade', () => {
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
    expect(labHtml).toContain('opacity: 0.68, roughness: 0.18');
    expect(labHtml).toContain('coarseFocus');
    expect(labHtml).toContain('valveKnob');
    expect(labHtml).toContain('frontBullnose');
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
