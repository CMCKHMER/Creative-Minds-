import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const labHtml = readFileSync(resolve('public/subjects/virtual-science-laboratory.html'), 'utf8');
const thermalModel = readFileSync(resolve('public/subjects/science-thermal-physics.js'), 'utf8');

const countOf = (haystack: string, needle: string) => haystack.split(needle).length - 1;

describe('Phase 2C-1: Advanced Interactive Microscope — eyepiece mode', () => {
  it('keeps the circular eyepiece viewport with optical edge darkening and a canvas HUD', () => {
    expect(labHtml).toContain('id="microscope-canvas"');
    expect(labHtml).toContain('microDrawVignette');
    expect(labHtml).toContain('grad.addColorStop(0.9, \'rgba(0, 0, 0, 0.42)\')');
    expect(labHtml).toContain('microDrawScaleBar');
    expect(labHtml).toContain('id="micro-mag-hud"');
    expect(labHtml).toContain('id="micro-z-hud"');
  });

  it('enters and exits the eyepiece without losing progress (no state reset on exit)', () => {
    expect(labHtml).toContain('function openMicroscope()');
    expect(labHtml).toContain('function closeMicroscope()');
    // closeMicroscope hides the modal but must not reset any microscope state
    const closeIdx = labHtml.indexOf('function closeMicroscope()');
    const closeBody = labHtml.slice(closeIdx, closeIdx + 700);
    expect(closeBody).toContain('state.microscopeOpen = false');
    expect(closeBody).not.toContain('state.microFocus =');
    expect(closeBody).not.toContain('state.microStageX =');
    expect(closeBody).not.toContain('microTasks = {');
    // saved between sessions inside the modal copy
    expect(labHtml).toContain('saved when you exit the eyepiece');
  });

  it('renders only while open and keeps the animate-loop hook intact', () => {
    expect(labHtml).toContain('if (state.microscopeOpen) drawMicroscopeSpecimen();');
    expect(labHtml).toContain("if (!state.microscopeOpen) return;\n                if (!microEnsureCanvas()) return;");
    // eyepiece canvas redraw is capped at ~30 FPS
    expect(labHtml).toContain("now - micro.lastDraw < 31");
  });
});

describe('Phase 2C-1: magnification, focus, stage and illumination', () => {
  it('maps magnification to a scientifically correct field of view (FN 20 eyepiece)', () => {
    expect(labHtml).toContain('const MICRO_FOV_UM = { 40: 5000, 100: 2000, 400: 500 };');
    expect(labHtml).toContain('const MICRO_DOF_UM = { 40: 26, 100: 7, 400: 1.8 };');
    expect(labHtml).toContain("microFmtUm(MICRO_FOV_UM[mag]) + ' wide · Depth of field");
    expect(labHtml).not.toContain("mag === 40 ? '500 µm' : (mag === 100 ? '200 µm' : '50 µm')");
    // smooth objective transition
    expect(labHtml).toContain('micro.fovUm += (targetFov - micro.fovUm) * Math.min(1, dt * 9);');
  });

  it('implements coarse and fine focus with real defocus blur, tilt and smooth transitions', () => {
    expect(labHtml).toContain('id="micro-coarse-slider"');
    expect(labHtml).toContain("data-input=\"micro-coarse-focus\"");
    expect(labHtml).toContain('id="micro-focus-slider"');
    expect(labHtml).toContain('function setMicroscopeCoarseFocus(val)');
    // fine knob is a relative micrometer-style knob (max ±6 µm per full sweep)
    expect(labHtml).toContain('const delta = (v - micro.lastFineVal) * 0.06;');
    // defocus is computed against the tilted specimen surface, not a flat constant
    expect(labHtml).toContain('const defocusUm = state.microFocus - microSurfaceZUm(state.microStageX, state.microStageY);');
    expect(labHtml).toContain('function microSurfaceZUm(wx, wy)');
    expect(labHtml).toContain('const targetBlur = Math.min(MICRO_BLUR_MAX_PX, Math.abs(defocusUm) * pxPerUm * 1.15);');
    expect(labHtml).toContain('micro.blurPx += (targetBlur - micro.blurPx) * Math.min(1, dt * 7);');
    // blur uses the canvas filter with a graceful fallback
    expect(labHtml).toContain("ctx.filter = 'blur(' + micro.blurPx.toFixed(1) + 'px)'");
    expect(labHtml).toContain('downscale then upscale to soften the image');
    // focus status text is preserved and extended
    expect(labHtml).toContain("'Sharp Focus'");
    expect(labHtml).toContain("'Slightly Blurred'");
    expect(labHtml).toContain("'Adjust Focus'");
  });

  it('moves the slide horizontally and vertically by drag, sliders or keys', () => {
    expect(labHtml).toContain('function bindMicroViewportEvents()');
    expect(labHtml).toContain('canvas.addEventListener(\'pointerdown\'');
    expect(labHtml).toContain('nudgeMicroslide(-dx / k, -dy / k)');
    expect(labHtml).toContain('function nudgeMicroslide(dxUm, dyUm)');
    expect(labHtml).toContain('MICRO_STAGE_LIMIT_X_UM = 1900');
    expect(labHtml).toContain('MICRO_STAGE_LIMIT_Y_UM = 1500');
    expect(labHtml).toContain("if (e.code === 'ArrowUp') { nudgeMicroslide(0, -90); e.preventDefault(); return; }");
    expect(labHtml).toContain('id="micro-stage-readout"');
    expect(labHtml).toContain('function resetMicroscopeStage()');
    expect(labHtml).toContain("data-action=\"micro-reset-view\"");
  });

  it('adjusts LED illumination and image brightness with realistic side effects', () => {
    expect(labHtml).toContain('id="micro-illum-slider"');
    expect(labHtml).toContain('id="micro-bright-slider"');
    expect(labHtml).toContain('function setMicroscopeIllumination(val)');
    expect(labHtml).toContain('function setMicroscopeBrightness(val)');
    expect(labHtml).toContain('function microApplyIllumination(ctx, size)');
    // dim lamp darkens and adds shot noise; overbright lamp washes out
    expect(labHtml).toContain('if (illum < 0.34)');
    expect(labHtml).toContain('if (illum > 0.86)');
  });
});

describe('Phase 2C-1: realistic specimen observation', () => {
  it('builds a deterministic Elodea specimen with all required structures', () => {
    expect(labHtml).toContain('function buildMicroSpecimen()');
    expect(labHtml).toContain('microRng(0x2C11C1)');
    for (const marker of ['nucleus', 'nuR', 'chloros', 'granules', 'isEdge', 'stoma']) {
      expect(countOf(labHtml, marker)).toBeGreaterThan(0);
    }
    expect(labHtml).toContain('micro.stoma = { cx:');
    // cell size in micrometers (not pixels), so FOV mapping is physically right
    expect(labHtml).toContain('const cellW = 150, cellH = 62;');
  });

  it('draws walls, membrane, cytoplasm, vacuole, nucleus and chloroplasts with LOD gating', () => {
    expect(labHtml).toContain('function microDrawCell(R, cell)');
    expect(labHtml).toContain('function microCellLod(longPx)');
    expect(labHtml).toContain('if (lod >= 3)');
    // cell wall + inner plasma membrane line only at 400x resolution
    expect(labHtml).toContain("ctx.strokeStyle = 'rgba(27, 94, 32, 0.95)'");
    expect(labHtml).toContain("ctx.strokeStyle = 'rgba(46, 84, 48, 0.5)'");
    expect(labHtml).toContain('granum stripes at 400x');
    expect(labHtml).toContain('microDrawStoma(R)');
  });

  it('animates scientifically plausible cyclosis streaming and Brownian motion', () => {
    expect(labHtml).toContain('const a = ch.a0 + ch.speed * t;');
    expect(labHtml).toContain('(0.055 + rng() * 0.075) * (rng() < 0.5 ? 1 : -1)');
    expect(labHtml).toContain('Math.sin(t * 1.3 + g.ph) + Math.sin(t * 2.7 + g.ph * 1.7)');
    expect(labHtml).toContain('Math.sin(t * cell.nucleus.speed + cell.nucleus.phase) * 0.9');
  });

  it('does not simply enlarge a flat image — detail appears only at higher magnification', () => {
    // 40x cells are ~13 px wide and stay at LOD 0-1 (walls only)
    expect(labHtml).toContain('if (longPx >= 60) return 3;');
    // organelles are drawn only from LOD 2 upward
    expect(labHtml).toContain('if (lod >= 2)');
  });
});

describe('Phase 2C-1: scientific discovery layer', () => {
  it('identifies structures with ESL-friendly descriptions and resolution gating', () => {
    expect(labHtml).toContain('const MICRO_STRUCTURE_INFO = {');
    for (const key of ['cell_wall', 'cell_membrane', 'cytoplasm', 'central_vacuole', 'nucleus', 'nucleolus', 'chloroplast', 'guard_cell', 'stoma']) {
      expect(labHtml).toContain(key + ': { name:');
    }
    expect(labHtml).toContain('function microIdentifyAtPoint(wx, wy, pxPerUm, tNow)');
    expect(labHtml).toContain('function identifyMicroscopeStructure(clientX, clientY)');
    expect(labHtml).toContain('Too small to identify at ');
    expect(labHtml).toContain('It catches light to make sugar for the plant (photosynthesis).');
    expect(labHtml).toContain('It stores the DNA and sends instructions to the cell.');
  });

  it('runs the six guided observation tasks and records completion', () => {
    expect(labHtml).toContain('const MICRO_TASK_DEFS = [');
    for (const task of ['focus_low', 'move_slide', 'identify_chloroplast', 'identify_nucleus', 'compare_mags', 'snapshot']) {
      expect(labHtml).toContain("id: '" + task + "'");
    }
    expect(labHtml).toContain('function completeMicroTask(taskId)');
    expect(labHtml).toContain('function renderMicroTaskList()');
    expect(labHtml).toContain('id="micro-task-list"');
    expect(labHtml).toContain('id="micro-task-count"');
  });

  it('captures eyepiece snapshots into the Experiment Journal with download', () => {
    expect(labHtml).toContain('function captureMicroscopeSnapshot()');
    expect(labHtml).toContain("canvas.toDataURL('image/jpeg', 0.86)");
    expect(labHtml).toContain("data-action=\"download-snapshot\"");
    expect(labHtml).toContain('function downloadMicroscopeSnapshot(imgEl)');
    expect(labHtml).toContain('state.microSnapshots.push(dataUrl)');
    expect(labHtml).toContain('entry.image = dataUrl');
  });

  it('records structured observations with magnification, stage and lamp data', () => {
    expect(labHtml).toContain('function recordMicroscopeObservation()');
    expect(labHtml).toContain("'Microscope Observation — ' + state.microMag + 'x'");
    expect(labHtml).toContain('data-action="micro-record"');
    expect(labHtml).toContain('data-action="micro-snapshot"');
  });
});

describe('Phase 2C-1: experiment, journal, progress and dashboard integration', () => {
  it('preserves the Cellular Microscopy completion condition and the five experiments', () => {
    expect(labHtml).toContain("markDiscoveryTask('use_microscope');");
    for (const id of ['boil_water', 'chemical_indicator', 'weigh_vessel', 'use_microscope', 'inspect_safety']) {
      expect(labHtml).toContain("id: '" + id + "'");
    }
    expect(labHtml).toContain("'Discovery Trial Complete: Cellular Microscopy Inspection!'");
  });

  it('adds the micro checklist to the dashboard experiment and progress tabs', () => {
    expect(labHtml).toContain('Micro-Lab Observation Checklist — Task 4 Add-on');
    expect(labHtml).toContain('Cellular Microscopy (Phase 2C-1)');
    expect(labHtml).toContain('Guided eyepiece checklist finished. Snapshots saved: ');
    expect(labHtml).toContain('state.completedDiscoveryTasks.size / 5) * 100');
  });

  it('exposes the new controls through the LabApp stub and real export', () => {
    for (const fn of ['setMicroscopeCoarseFocus', 'setMicroscopeIllumination', 'setMicroscopeBrightness',
      'resetMicroscopeStage', 'captureMicroscopeSnapshot', 'recordMicroscopeObservation',
      'identifyMicroscopeStructure']) {
      expect(labHtml).toContain("'" + fn + "'");
      expect(countOf(labHtml, 'function ' + fn)).toBe(1);
    }
    expect(labHtml).toContain('__microscope: {');
    expect(labHtml).toContain('get fovUmByMag() { return MICRO_FOV_UM; }');
  });

  it('renders journal entries with snapshot images', () => {
    expect(labHtml).toContain("entry.image ? `<img src=\"${entry.image}\"");
    expect(labHtml).toContain('alt="Microscope snapshot"');
  });
});

describe('Phase 2C-1: code protection — nothing else changed', () => {
  it('preserves Phase 2A/2B liquid + thermal physics and the G3/G4/G5 graphics markers', () => {
    expect(thermalModel).toContain('WATER_LATENT_HEAT_J_KG');
    expect(labHtml).toContain('function pourLiquidBetweenVessels(source, target)');
    expect(labHtml).toContain('function handleViewportTapOrClick(clientX, clientY)');
    expect(labHtml).toContain('raycaster.intersectObjects(state.interactableMeshes, false)');
    // G5 markers
    expect(labHtml).toContain('markShadowMapDirty');
    expect(labHtml).toContain('G5-static-batch');
    expect(labHtml).toContain('__profile: {');
    // G3 equipment baseline untouched
    expect(labHtml).toContain('microGroup.add(coarseFocusR)');
    expect(labHtml).toContain('microGroup.position.set(1.05, 0.935, 0.25)');
    expect(labHtml).toContain("id: 'compound_microscope'");
  });

  it('keeps the preserved interaction anchor "Look Through Eyepiece"', () => {
    expect(labHtml).toContain("'Look Through Eyepiece'");
    expect(labHtml).toContain("if (eq.id === 'compound_microscope')");
  });

  it('defines the microscope section once with balanced structure', () => {
    for (const fn of ['openMicroscope', 'closeMicroscope', 'setMicroscopeMag', 'updateMicroscopeFocus', 'drawMicroscopeSpecimen', 'buildMicroSpecimen', 'microDrawCell', 'microIdentifyAtPoint']) {
      expect(countOf(labHtml, 'function ' + fn)).toBe(1);
    }
    // no new external dependency was added
    expect(labHtml).not.toContain('script src="http');
  });
});
