// @vitest-environment node
import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const THREE_PATH = path.join(ROOT, 'public/assets/vendor/three-r128.min.js');
const STUDIO_PATH = path.join(ROOT, 'public/subjects/science-3d-studio.js');
const SCIENCE_HTML_PATH = path.join(ROOT, 'public/subjects/science.html');
const OBSERVATORY_HTML_PATH = path.join(ROOT, 'public/subjects/solar-system-observatory.html');

interface MaterialSet {
  primaryMat: { roughness: number; metalness: number; wireframe: boolean; userData: { role: string } };
  secondaryMat: { roughness: number; metalness: number; wireframe: boolean; userData: { role: string } };
  emissiveMat: { emissiveIntensity: number; wireframe: boolean; roughness: number; userData: { role: string } };
  secondaryEmissiveMat: { emissiveIntensity: number; wireframe: boolean; userData: { role: string } };
  glassMat: { roughness: number; metalness: number; opacity: number; transparent: boolean; wireframe: boolean; userData: { role: string } };
  solarMat: { wireframe: boolean; userData: { role: string } };
  list: Array<{ dispose: () => void }>;
}

interface StudioApi {
  MODELS: Record<string, { id: string; name: string; domain: string; concept: string; primitives: string; observePrompt: string }>;
  MODEL_ORDER: string[];
  PALETTES: Record<string, { label: string }>;
  ENVIRONMENTS: Record<string, { label: string }>;
  buildProceduralModel: (
    THREE: Record<string, unknown>,
    type: string,
    opts?: Record<string, unknown>
  ) => {
    type: string;
    group: {
      name: string;
      getObjectByName: (name: string) => unknown;
      traverse: (cb: (child: { isMesh?: boolean; geometry?: { dispose?: () => void } }) => void) => void;
    };
    materials: MaterialSet;
    dispose: () => void;
  };
  applyMaterialParams: (mats: MaterialSet, opts: Record<string, unknown>) => void;
  measureMeshStats: (group: unknown) => { triangles: number; vertices: number; meshes: number };
  serializeGroupToOBJ: (group: unknown, modelType?: string) => string;
}

function loadStudioRuntime(): { THREE: Record<string, unknown>; studio: StudioApi } {
  const ctx: Record<string, unknown> = {
    console,
    Math,
    Number,
    String,
    Object,
    Array,
    Boolean,
    Float32Array,
    Uint16Array,
    Uint32Array,
    setTimeout,
    clearTimeout,
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  const vmCtx = vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(THREE_PATH, 'utf8'), vmCtx, { filename: 'three-r128.min.js' });
  vm.runInContext(fs.readFileSync(STUDIO_PATH, 'utf8'), vmCtx, { filename: 'science-3d-studio.js' });
  return {
    THREE: ctx.THREE as Record<string, unknown>,
    studio: ctx.CMCScience3DStudio as StudioApi,
  };
}

describe('CMC Science Nova3D Parametric Studio', () => {
  const { THREE, studio } = loadStudioRuntime();

  it('registers all 4 procedural models, 3 palettes, and 3 environment lighting presets', () => {
    expect(studio.MODEL_ORDER).toEqual(['drone', 'core', 'satellite', 'crystal']);
    expect(Object.keys(studio.PALETTES)).toEqual(['cyber', 'gold', 'stealth']);
    expect(Object.keys(studio.ENVIRONMENTS)).toEqual(['studio', 'deepspace', 'lab']);
    for (const id of studio.MODEL_ORDER) {
      expect(studio.MODELS[id].concept.length).toBeGreaterThan(20);
      expect(studio.MODELS[id].observePrompt.length).toBeGreaterThan(15);
    }
  });

  it('builds all 4 procedural 3D models with expected sub-parts, positive stats, and safe disposal', () => {
    const expectedParts: Record<string, string[]> = {
      drone: ['drone_fuselage', 'drone_visor', 'rotor_0', 'rotor_1', 'rotor_2', 'rotor_3', 'drone_gimbal'],
      core: ['fusion_singularity', 'inner_cage', 'containment_ring_0', 'containment_ring_1', 'containment_ring_2'],
      satellite: ['sat_bus', 'sat_parabolic_dish', 'sat_feed_horn', 'sat_solar_panel_0', 'sat_solar_panel_1'],
      crystal: ['crystal_obelisk', 'crystal_optic_axis', 'crystal_prism_0', 'floating_ring'],
    };

    for (const type of studio.MODEL_ORDER) {
      const built = studio.buildProceduralModel(THREE, type, { theme: 'cyber', roughness: 0.3, metalness: 0.8, emissive: 1.5 });
      expect(built.type).toBe(type);
      const stats = studio.measureMeshStats(built.group);
      expect(stats.meshes).toBeGreaterThanOrEqual(7);
      expect(stats.triangles).toBeGreaterThan(100);
      expect(stats.vertices).toBeGreaterThan(100);

      for (const part of expectedParts[type]) {
        expect(built.group.getObjectByName(part)).toBeTruthy();
      }

      // Three.js r128-safe translucent glass (transparent/opacity rather than unreliable transmission)
      expect(built.materials.glassMat.transparent).toBe(true);
      expect(built.materials.glassMat.opacity).toBeCloseTo(0.78, 2);

      let disposedGeos = 0;
      const seen = new Set<unknown>();
      built.group.traverse((child) => {
        if (child.isMesh && child.geometry && !seen.has(child.geometry)) {
          seen.add(child.geometry);
          const orig = child.geometry.dispose!.bind(child.geometry);
          child.geometry.dispose = () => {
            disposedGeos++;
            orig();
          };
        }
      });

      built.dispose();
      expect(disposedGeos).toBe(seen.size);
    }
  });

  it('updates PBR sliders by material role without overwriting glass or solar wireframe', () => {
    const built = studio.buildProceduralModel(THREE, 'satellite', {
      theme: 'gold',
      roughness: 0.3,
      metalness: 0.8,
      emissive: 1.5,
      wireframe: false,
    });

    studio.applyMaterialParams(built.materials, {
      roughness: 0.85,
      metalness: 0.25,
      emissive: 3.0,
      wireframe: false,
    });

    expect(built.materials.primaryMat.roughness).toBeCloseTo(0.85, 5);
    expect(built.materials.primaryMat.metalness).toBeCloseTo(0.25, 5);
    expect(built.materials.secondaryMat.roughness).toBeCloseTo(0.95, 5);
    expect(built.materials.secondaryMat.metalness).toBeCloseTo(0.05, 5);
    expect(built.materials.emissiveMat.emissiveIntensity).toBeCloseTo(3.0, 5);
    expect(built.materials.secondaryEmissiveMat.emissiveIntensity).toBeCloseTo(3.6, 5);

    // Glass retains its crisp translucent specular look, solar stays wireframe grid
    expect(built.materials.glassMat.roughness).toBeCloseTo(0.08, 5);
    expect(built.materials.glassMat.metalness).toBeCloseTo(0.12, 5);
    expect(built.materials.glassMat.opacity).toBeCloseTo(0.78, 5);
    expect(built.materials.solarMat.wireframe).toBe(true);

    studio.applyMaterialParams(built.materials, {
      roughness: 0.2,
      metalness: 0.9,
      emissive: 1.0,
      wireframe: true,
    });
    expect(built.materials.primaryMat.wireframe).toBe(true);
    expect(built.materials.glassMat.wireframe).toBe(true);
    expect(built.materials.solarMat.wireframe).toBe(true);

    built.dispose();
  });

  it('exports valid Wavefront .OBJ files with in-range vertex and normal indices', () => {
    for (const type of studio.MODEL_ORDER) {
      const built = studio.buildProceduralModel(THREE, type, { theme: 'stealth' });
      const stats = studio.measureMeshStats(built.group);
      const obj = studio.serializeGroupToOBJ(built.group, type);

      const vLines = obj.match(/^v /gm) || [];
      const vnLines = obj.match(/^vn /gm) || [];
      const fLines = obj.match(/^f .+$/gm) || [];

      expect(vLines.length).toBe(stats.vertices);
      expect(vnLines.length).toBe(stats.vertices);
      expect(fLines.length).toBe(stats.triangles);

      for (const line of fLines) {
        const tokens = line.slice(2).trim().split(/\s+/);
        expect(tokens.length).toBe(3);
        for (const tok of tokens) {
          const [vStr, vnStr] = tok.split('//');
          const vIdx = Number(vStr);
          const vnIdx = Number(vnStr);
          expect(vIdx).toBeGreaterThanOrEqual(1);
          expect(vIdx).toBeLessThanOrEqual(vLines.length);
          expect(vnIdx).toBeGreaterThanOrEqual(1);
          expect(vnIdx).toBeLessThanOrEqual(vnLines.length);
        }
      }

      built.dispose();
    }
  });

  it('keeps OBJ normalOffset independent from vertexOffset when an earlier mesh lacks normals', () => {
    const GroupCtor = THREE.Group as new () => { add: (m: unknown) => void };
    const MeshCtor = THREE.Mesh as new (g: unknown) => { name: string };
    const BufferGeoCtor = THREE.BufferGeometry as new () => {
      setAttribute: (name: string, attr: unknown) => void;
      dispose: () => void;
    };
    const BufferAttrCtor = THREE.BufferAttribute as new (arr: Float32Array, itemSize: number) => unknown;

    const grp = new GroupCtor();

    // First mesh: 3 vertices, NO normals
    const gNoNorm = new BufferGeoCtor();
    gNoNorm.setAttribute('position', new BufferAttrCtor(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3));
    const m1 = new MeshCtor(gNoNorm);
    m1.name = 'plain_tri';
    grp.add(m1);

    // Second mesh: 3 vertices WITH normals -> normal indices MUST start at 1 (not 4!)
    const gWithNorm = new BufferGeoCtor();
    gWithNorm.setAttribute('position', new BufferAttrCtor(new Float32Array([0, 0, 1, 1, 0, 1, 0, 1, 1]), 3));
    gWithNorm.setAttribute('normal', new BufferAttrCtor(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
    const m2 = new MeshCtor(gWithNorm);
    m2.name = 'lit_tri';
    grp.add(m2);

    const obj = studio.serializeGroupToOBJ(grp, 'mixed');
    expect(obj).toContain('f 1 2 3');
    expect(obj).toContain('f 4//1 5//2 6//3');

    gNoNorm.dispose();
    gWithNorm.dispose();
  });

  it('integrates the Helios solar-system observatory into Science with local assets and landscape guidance', () => {
    const science = fs.readFileSync(SCIENCE_HTML_PATH, 'utf8');
    const observatory = fs.readFileSync(OBSERVATORY_HTML_PATH, 'utf8');
    const head = observatory.split('</head>')[0];

    expect(science).toContain('id="solar-system"');
    expect(science).toContain('href="./solar-system-observatory.html"');
    expect(science).toContain('src="./solar-system-observatory.html"');
    expect(science).toContain('title="Helios Observatory interactive 3D solar system"');
    expect(head).toContain('<link rel="stylesheet" href="./solar-system-observatory.css">');
    expect(head).toContain('<script src="../assets/vendor/three-r128.min.js"></script>');
    expect(observatory).toContain('Rotate your device for a wider observatory view.');
    expect(observatory).toContain('id="btn-open-compare"');
    expect(observatory).toContain('id="btn-open-research"');
    expect(observatory).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com/i);
  });

  it('wires science.html offline with vendored Three.js r128 and zero external CDNs', () => {
    const html = fs.readFileSync(SCIENCE_HTML_PATH, 'utf8');
    const head = html.split('</head>')[0];

    expect(head).toContain('<script src="../assets/vendor/three-r128.min.js"></script>');
    expect(head).toContain('<script src="./science-3d-studio.js?v=1"></script>');

    // Zero external CDN script or stylesheet dependencies
    expect(html).not.toMatch(/cdn\.tailwindcss\.com|cdnjs\.cloudflare\.com|unpkg\.com|jsdelivr\.net/i);
    expect(html).not.toContain('CMC_GATE.guard(');
    expect(html).not.toMatch(/<form[\s>]/i);

    // Core interactive elements present
    expect(html).toContain('id="studio-3d"');
    expect(html).toContain('id="science-studio-root"');
    expect(html).toContain('id="studio-export-obj"');
    expect(html).toContain('data-model="drone"');
    expect(html).toContain('data-model="core"');
    expect(html).toContain('data-model="satellite"');
    expect(html).toContain('data-model="crystal"');
  });
});
