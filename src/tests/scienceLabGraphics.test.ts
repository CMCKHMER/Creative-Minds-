import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalModel = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');

describe('Science Laboratory graphics upgrades', () => {
  it('uses balanced lighting and a bounded soft-shadow setup with mobile quality tiers', () => {
    expect(labHtml).toContain('new THREE.HemisphereLight(0xeef3f8, 0x5d6a74, 0.38)');
    expect(labHtml).toContain('renderer.toneMappingExposure = 1.05');
    expect(labHtml).toContain('THREE.PCFSoftShadowMap');
    expect(labHtml).toContain("level === 'high' ? 2048 : 1024");
    expect(labHtml).toContain("level !== 'low'");
    expect(labHtml).toContain("window.matchMedia('(max-width: 720px), (pointer: coarse)')");
  });

  it('positions mission overlays below the variable-height header to prevent HUD overlap', () => {
    expect(labHtml).toContain('top: 96px');
    expect(labHtml).toContain('background: rgba(2, 6, 23, 0.98)');
    expect(labHtml).toContain('function positionMissionOverlays()');
    expect(labHtml).toContain('header.getBoundingClientRect().bottom');
    expect(labHtml).toContain('const missionTop = headerBottom + 22');
    expect(labHtml).toContain('mission.style.top = missionTop + \'px\'');
    expect(labHtml).toContain('new ResizeObserver(positionMissionOverlays)');
    expect(labHtml).toContain('positionMissionOverlays();');
  });

  it('adds a responsive mission HUD, protocol and telemetry-aware Socratic copilot', () => {
    expect(labHtml).toContain('id="mission-hud"');
    expect(labHtml).toContain('id="mission-protocol-panel"');
    expect(labHtml).toContain('id="lab-copilot-panel"');
    expect(labHtml).toContain('data-action="open-notebook"');
    expect(labHtml).toContain('data-tab="journal"');
    expect(labHtml).toContain('data-action="record-current-reading"');
    expect(labHtml).toContain('function updateCopilotTelemetry()');
    expect(labHtml).toContain('function getCopilotReply(question)');
    expect(labHtml).toContain('function recordCopilotReading()');
    expect(labHtml).toContain('Heating a sealed vessel can trap expanding vapor and pressure');
    expect(labHtml).toContain('never add water to concentrated acid');
    expect(labHtml).toContain('Tonlé Sap');
    expect(labHtml).toContain('Molarity (M, កំហាប់ម៉ូល)');
    expect(labHtml).toContain('15000');
    expect(labHtml).toContain('prepared vessel contains 250 mL');
  });

  it('supports a compact Copilot pill and removes duplicate telemetry from its card', () => {
    expect(labHtml).toContain('id="copilot-collapse-toggle"');
    expect(labHtml).toContain('data-action="toggle-copilot-collapse"');
    expect(labHtml).toContain('.copilot-collapsed .copilot-content { display: none; }');
    expect(labHtml).toContain('toggle.setAttribute(\'aria-expanded\', String(!collapsed))');
    expect(labHtml).not.toContain('id="copilot-telemetry"');
  });

  it('shows equipment-specific AR tooltips at current raycast hits', () => {
    expect(labHtml).toContain('id="ar-hover-tooltip"');
    expect(labHtml).toContain('function showArHoverTooltip(eq, hit)');
    expect(labHtml).toContain('hit.point.clone().project(camera)');
    expect(labHtml).toContain('child.userData.interactive = true');
    expect(labHtml).toContain('child.userData.equipmentId = config.id');
    expect(labHtml).toContain('showArHoverTooltip(eq, equipmentHit)');
    expect(labHtml).toContain('Inspect Flame Controls');
  });

  it('tracks and charts recorded phase-change readings in the digital notebook', () => {
    expect(labHtml).toContain('id="notebook-modal"');
    expect(labHtml).toContain('id="boiling-curve-chart"');
    expect(labHtml).toContain('function drawBoilingCurveChart()');
    expect(labHtml).toContain('function renderBoilingCurveSamples()');
    expect(labHtml).toContain('data-action="record-notebook-reading"');
    expect(labHtml).toContain('boilingCurveSamples.push(sample)');
    expect(labHtml).toContain('sample.temperatureC');
    expect(labHtml).toContain('formatExperimentTime(elapsedSeconds)');
    expect(labHtml).toContain('state.notebookOpen = true');
    expect(labHtml).toContain('state.notebookOpen = false');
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
    expect(labHtml).toContain('clearcoatRoughness: 0.12');
    expect(labHtml).toContain('metalness: 0.72, roughness: 0.42');
    expect(labHtml).toContain('opacity: 0.72, roughness: 0.08');
    expect(labHtml).toContain('coarseFocus');
    expect(labHtml).toContain('valveKnob');
    expect(labHtml).toContain('frontBullnose');
  });

  it('adds a compact studio-style environment reflection and subtle bench surface relief', () => {
    expect(labHtml).toContain('function createLabEnvironmentMap()');
    expect(labHtml).toContain('new THREE.CubeTexture(faces)');
    expect(labHtml).toContain('environment.generateMipmaps = true');
    expect(labHtml).toContain('function applyLabEnvironmentToMetalwork()');
    expect(labHtml).toContain('material.metalness >= 0.65 ? 0.55 : 0.35');
    expect(labHtml).toContain('envMap: labEnvironmentMap, envMapIntensity: 1.1');
    expect(labHtml).toContain('bumpMap: labSurfaceTexture, bumpScale: 0.012');
  });

  it('adds thin borosilicate wall edges and clearer liquid reflections with shared materials', () => {
    expect(labHtml).toContain('borosilicateOuterMaterial = new THREE.MeshPhysicalMaterial');
    expect(labHtml).toContain('borosilicateInnerMaterial = new THREE.MeshPhysicalMaterial');
    expect(labHtml).toContain('radius - 0.0025');
    expect(labHtml).toContain('innerWall.userData.ignoreRaycast = true');
    expect(labHtml).toContain('vessel.liquidMesh.material.opacity = 0.56');
    expect(labHtml).toContain('new THREE.TorusGeometry(topR, 0.0075, 10, 28)');
    expect(labHtml).toContain('clearcoat: 0.85, clearcoatRoughness: 0.08');
    expect(labHtml).toContain('opacity: 0.78');
  });

  it('adds small optical hardware detail without changing the existing microscope interaction', () => {
    expect(labHtml).toContain('const slideClipGeometry = new THREE.BoxGeometry(0.032, 0.005, 0.01)');
    expect(labHtml).toContain('new THREE.Mesh(slideClipGeometry, brushedSteelMat)');
    expect(labHtml).toContain('microGroup.add(slideClip)');
    expect(labHtml).toContain("id: 'use_microscope'");
  });

  it('adds shared fine geometry to microscope optics, burner gauze, rounded tubes and digital instruments', () => {
    for (const detail of [
      'objectiveBarrelGeometry', 'ocularLensGeometry', 'coarseFocus', 'fineFocus', 'condenser',
      'gauzeWireGeometry', 'valvePointer', 'tubeBodyGeometry', 'tubeBottomGeometry',
      'tubeRimGeometry', 'scaleScreenFrame', 'panRim', 'modeButtonGeometry'
    ]) {
      expect(labHtml).toContain(detail);
    }
    expect(labHtml).toContain('new THREE.LineSegments(tickGeometry, graduationTickMaterial)');
    expect(labHtml).toContain('burnerFlameGroup.scale.set(1, flicker, 1)');
  });

  it('adds cabinet, drawer, hood and sink fixture details without changing room anchors', () => {
    for (const detail of ['drawerFaceGeometry', 'westDoorGeometry', 'cabinetCrossbarGeometry', 'exhaustDuct', 'sashHandle', 'drainRim', 'faucetLeverGeometry']) {
      expect(labHtml).toContain(detail);
    }
    for (const id of ['bunsen_burner', 'test_tube_rack', 'digital_thermometer', 'compound_microscope', 'electronic_scale', 'laboratory_sink', 'chemical_cabinet', 'fume_hood']) {
      expect(labHtml).toContain(`id: '${id}'`);
    }
    expect(labHtml).toContain('burnerGroup.position.set(-1.55, 0.935, 0.52)');
    expect(labHtml).toContain('rackGroup.position.set(-2.25, 0.935, 0.45)');
    expect(labHtml).toContain('microGroup.position.set(1.05, 0.935, 0.25)');
    expect(labHtml).toContain('scaleGroup.position.set(-4.5, 0.935, -0.95)');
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

  it('Phase G3: pins the high-detail equipment baseline with shared PBR materials and helpers', () => {
    for (const detail of [
      'createRoundedBoxGeometry', 'createCoiledCableGeometry', 'createGhsDiamondTexture',
      'microGroup.add(coarseFocusR)', 'microGroup.add(fineFocus)',
      'enamelMat', 'gripMat', 'brushedSteelMat', 'rubberMat', 'opticalGlassMat',
      'sashFrame'
    ]) {
      expect(labHtml).toContain(detail);
    }
  });
});
