// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';
import { KHMER_SUBJECT_PAGES } from '../lib/sitePages';
import { TICKER_HIGHLIGHTS } from '../data/tickerHighlights';
import { searchCore } from '../lib/coreSearch';

const root = process.cwd();

function makeMock2dContext() {
  const ops = { fillRect: 0, gradients: 0 };
  return {
    ops,
    fillStyle: '',
    fillRect() { ops.fillRect++; },
    createRadialGradient() {
      ops.gradients++;
      return { addColorStop() {} };
    },
  };
}

function bootThreeWithWatPhnom(withCanvas = true) {
  const ctx2dList: ReturnType<typeof makeMock2dContext>[] = [];
  const sandbox: Record<string, unknown> = {
    console,
    Math,
    Date,
    Float32Array,
    Uint16Array,
    Uint32Array,
    setTimeout,
    clearTimeout,
    performance: { now: () => 0 },
    document: withCanvas
      ? {
          getElementById: () => null,
          createElement(tag: string) {
            if (tag !== 'canvas') return {};
            const c = makeMock2dContext();
            ctx2dList.push(c);
            return { width: 0, height: 0, getContext: () => c };
          },
        }
      : undefined,
  };
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  const ctx = vm.createContext(sandbox);
  const threeCode = readFileSync(resolve(root, 'public/assets/vendor/three-r128.min.js'), 'utf8');
  const wpCode = readFileSync(resolve(root, 'public/subjects/wat-phnom-3d.js'), 'utf8');
  vm.runInContext(threeCode, ctx, { filename: 'three-r128.min.js' });
  vm.runInContext(wpCode, ctx, { filename: 'wat-phnom-3d.js' });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { win: sandbox as any, ctx2dList };
}

function measureRenderBudget(obj: {
  traverse: (fn: (c: {
    isMesh?: boolean;
    isInstancedMesh?: boolean;
    count?: number;
    castShadow?: boolean;
    geometry?: {
      index?: { count: number } | null;
      attributes?: { position?: { count: number } };
    };
  }) => void) => void;
}) {
  let meshes = 0;
  let uniqueTris = 0;
  let totalRenderedTris = 0;
  let shadowCasters = 0;
  let shadowTris = 0;
  obj.traverse((c) => {
    if (!c.isMesh || !c.geometry) return;
    meshes++;
    const g = c.geometry;
    const t = g.index ? g.index.count / 3 : (g.attributes?.position ? g.attributes.position.count / 3 : 0);
    const mult = c.isInstancedMesh ? (c.count ?? 1) : 1;
    uniqueTris += t;
    totalRenderedTris += t * mult;
    if (c.castShadow) {
      shadowCasters++;
      shadowTris += t * mult;
    }
  });
  return {
    meshes,
    uniqueTris: Math.round(uniqueTris),
    totalRenderedTris: Math.round(totalRenderedTris),
    shadowCasters,
    shadowTris: Math.round(shadowTris),
  };
}

describe('Wat Phnom canonical 3D builder (wat-phnom-3d.js)', () => {
  it('exports the UMD API and 5 historically grounded hotspots', () => {
    const { win } = bootThreeWithWatPhnom(true);
    expect(win.CMCWatPhnom).toBeDefined();
    expect(win.CMCWatPhnom.DESIGN_VERSION).toBe('wat-phnom-v1');
    expect(typeof win.createWatPhnomMonument).toBe('function');
    expect(typeof win.updateWatPhnomAnimation).toBe('function');
    expect(typeof win.setWatPhnomHover).toBe('function');
    expect(typeof win.setWatPhnomArchiveMode).toBe('function');
    expect(typeof win.setWatPhnomHotspotsVisible).toBe('function');
    expect(typeof win.getWatPhnomCameraTarget).toBe('function');
    expect(Array.isArray(win.WAT_PHNOM_HOTSPOTS)).toBe(true);
    expect(win.WAT_PHNOM_HOTSPOTS).toHaveLength(5);
    const ids = win.WAT_PHNOM_HOTSPOTS.map((h: { id: string }) => h.id);
    expect(ids).toEqual(['the-hill', 'stairway', 'lady-penh', 'temple', 'phnom-penh']);
  });

  it('keeps full showcase and 3-level LOD geometry strictly within smooth real-time GPU budgets', () => {
    const { win } = bootThreeWithWatPhnom(true);
    const full = win.createWatPhnomMonument({
      rawMeters: true,
      includePromenade: true,
      singleLevel: true,
      shadows: true,
      shrineLight: true,
    });
    const fullBudget = measureRenderBudget(full);
    expect(fullBudget.meshes).toBeLessThanOrEqual(85);
    expect(fullBudget.uniqueTris).toBeLessThanOrEqual(4500);
    expect(fullBudget.totalRenderedTris).toBeLessThanOrEqual(18000);
    expect(fullBudget.shadowCasters).toBeLessThanOrEqual(10);
    expect(fullBudget.shadowTris).toBeLessThanOrEqual(1600);
    expect(full.getObjectByName('PreahVihearSanctuary')).toBeDefined();
    expect(full.getObjectByName('PonheaYatStupa')).toBeDefined();
    expect(full.getObjectByName('DaunPenhShrine')).toBeDefined();
    expect(full.getObjectByName('GrandNagaStairway')).toBeDefined();

    const embedded = win.createWatPhnomMonument({
      night: false,
      hotspots: true,
      shadows: true,
    });
    const levels = embedded.userData.lod.levels;
    expect(levels).toHaveLength(3);
    const lod0 = measureRenderBudget(levels[0].object);
    const lod1 = measureRenderBudget(levels[1].object);
    const lod2 = measureRenderBudget(levels[2].object);
    expect(lod0.totalRenderedTris).toBeLessThanOrEqual(18000);
    expect(lod1.totalRenderedTris).toBeLessThanOrEqual(1200);
    expect(lod2.totalRenderedTris).toBeLessThanOrEqual(200);
    expect(lod2.shadowCasters).toBe(0);
  });

  it('supports hover outline, day/night mode, hotspot toggles, shrine animation, camera targets, and headless fallback', () => {
    const { win } = bootThreeWithWatPhnom(false);
    const group = win.createWatPhnomMonument({ night: false, hotspots: true, shrineLight: true });
    expect(group).toBeTruthy();

    win.setWatPhnomHover(group, true);
    expect(group.userData.outlineGroup.visible).toBe(true);
    expect(group.userData.materials.cyan.opacity).toBeGreaterThan(0.5);
    win.setWatPhnomHover(group, false);
    expect(group.userData.outlineGroup.visible).toBe(false);
    expect(group.userData.materials.cyan.opacity).toBe(0);

    win.setWatPhnomHotspotsVisible(group, true);
    expect(group.userData.hotspotMeshes.every((m: { visible: boolean }) => m.visible)).toBe(true);
    win.setWatPhnomHotspotsVisible(group, false);
    expect(group.userData.hotspotMeshes.every((m: { visible: boolean }) => !m.visible)).toBe(true);

    win.setWatPhnomArchiveMode(group, true);
    expect(group.userData.archiveNight).toBe(true);
    expect(group.userData.materials.lanternHalo.opacity).toBeGreaterThan(0.8);
    expect(group.userData.materials.vihearWall.emissiveIntensity).toBeGreaterThan(0.1);
    win.setWatPhnomArchiveMode(group, false);
    expect(group.userData.archiveNight).toBe(false);
    expect(group.userData.materials.lanternHalo.opacity).toBeLessThan(0.4);
    expect(group.userData.materials.vihearWall.emissiveIntensity).toBe(0);

    expect(() => win.updateWatPhnomAnimation(group, 1.25)).not.toThrow();
    const target = win.getWatPhnomCameraTarget(group, 'overview');
    expect(target.position).toBeDefined();
    expect(target.target).toBeDefined();
  });
});

describe('Wat Phnom standalone exhibit & archive-wide integrations', () => {
  it('uses the uploaded immersive Wat Phnom design with local runtime, generated utilities, and accessible fallbacks', () => {
    const html = readFileSync(resolve(root, 'public/subjects/wat-phnom-3d.html'), 'utf8');
    const utilities = readFileSync(resolve(root, 'public/subjects/wat-phnom-3d-utilities.css'), 'utf8');
    expect(html).not.toMatch(/<script[^>]+src="https?:\/\/(cdn\.|cdnjs\.|unpkg\.)/i);
    expect(html).toContain('src="../assets/js/cmc-auth-gate.js"');
    expect(html).toContain('href="./wat-phnom-3d-utilities.css"');
    expect(html).toContain('src="../assets/vendor/three-r128.min.js"');
    expect(html).not.toContain('cdn.tailwindcss.com');
    expect(html).not.toContain('cdnjs.cloudflare.com/ajax/libs/three');
    expect(html).toMatch(/<link rel="canonical" href="https:\/\//);
    expect(html).not.toMatch(/<script[^>]+src="https?:\/\//i);
    expect(html).not.toMatch(/<link[^>]+rel="stylesheet"[^>]+href="https?:\/\//i);
    expect(html).toContain("url('../assets/fonts/inter-latin-400.woff2')");
    for (const font of [
      'inter-latin-400.woff2', 'cormorant-garamond-latin-500.woff2', 'cormorant-garamond-latin-600.woff2',
      'cormorant-garamond-latin-700.woff2', 'kantumruy-pro-khmer-400.woff2', 'kantumruy-pro-khmer-600.woff2',
    ]) expect(existsSync(resolve(root, 'public/assets/fonts', font))).toBe(true);
    expect(html).toContain('id="heritage-explorer-root"');
    expect(html).toContain('window.CMCHeritageExplorer.mount');
    expect(html).toContain('src="./heritage-explorer-ui.js"');
    expect(html).toContain('src="./exhibit-share.js"');
    expect(html).toContain('The Birth of Phnom Penh');
    expect(html).toContain('Skip Hill Ascent');
    expect(html).toContain('Story Mode');
    expect(html).toContain('data-env="morning"');
    expect(html).toContain('data-env="golden"');
    expect(html).toContain('data-env="night"');
    expect(html).toContain('id="scene-fallback"');
    expect(html).toContain('#ui-chrome {');
    expect(html).toContain('position: fixed;\n            inset: 0;');
    expect(html).toContain('padding: max(.5rem, env(safe-area-inset-top)) clamp(.5rem, 2vw, 2rem)');
    expect(html).toContain('#info-card-region {');
    expect(html).toContain('align-items: center;\n            justify-content: flex-end;');
    expect(html).toContain('#info-drawer {');
    expect(html).toContain('width: min(100%, 24.6875rem);');
    expect(html).toContain('max-width: 100%;');
    expect(html).toContain('#panel-body, #panel-title, #panel-khmer { max-width: 100%; overflow-wrap: anywhere; }');
    expect(html).toContain('#panel-facts > div { overflow-wrap: anywhere; }');
    expect(html).toContain('Return to Archive Hub');
    expect(html).toContain('href="./cambodia-history.html#subject-content"');
    expect(html).toContain('href="./khmer-time-archive.html#middle"');
    expect(html).toContain('@media (orientation:landscape)');
    expect(html).not.toMatch(/maximum-scale=|user-scalable=no/i);
    expect(utilities).toContain('.font-serif');
    expect(utilities).toContain('.bg-khmerRed');
    expect(utilities).toContain('.text-khmerAmber');

    const scripts = [...html.matchAll(/<script(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi)];
    const lastInline = scripts.at(-1)?.[1] ?? '';
    expect(lastInline.length).toBeGreaterThan(1000);
    expect(() => new vm.Script(lastInline, { filename: 'wat-phnom-3d-inline.js' })).not.toThrow();
  });

  it('integrates canonical Wat Phnom alongside Independence Monument in the 3D city map & spatial map', () => {
    const ppHtml = readFileSync(resolve(root, 'public/subjects/phnom-penh-3d.html'), 'utf8');
    const headEnd = ppHtml.indexOf('</head>');
    const wpScriptIdx = ppHtml.indexOf('<script src="./wat-phnom-3d.js?v=1"></script>');
    expect(wpScriptIdx).toBeGreaterThan(0);
    expect(wpScriptIdx).toBeLessThan(headEnd);
    expect(ppHtml).toContain('window.createWatPhnomMonument(');
    expect(ppHtml).toContain('window.setWatPhnomHover(');
    expect(ppHtml).toContain('window.setWatPhnomArchiveMode(');
    expect(ppHtml).toContain('window.updateWatPhnomAnimation(');
    expect(ppHtml).toContain('data-pp-preset="wat-phnom"');
    expect(ppHtml).toContain('Open Full Wat Phnom 3D Exhibit');
    expect(ppHtml).toContain('Open Full Independence 3D Exhibit');
    expect(ppHtml).toContain('Open National Museum 3D Exhibit');
    expect(ppHtml).toContain("'national-museum': { href: './national-museum-3d.html'");

    const mapSrc = readFileSync(resolve(root, 'public/subjects/cambodia-spatial-map.js'), 'utf8');
    expect(mapSrc).toContain("id: 'watPhnom'");
    expect(mapSrc).toContain("href: './wat-phnom-3d.html'");
    expect(mapSrc).toContain("id: 'independenceMonument'");
    expect(mapSrc).toContain("href: './independence-monument-3d.html'");
  });

  it('adds Wat Phnom founding story & canonical 3D diorama into Khmer Time Archive without resizing containers', () => {
    const archiveHtml = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    const headEnd = archiveHtml.indexOf('</head>');
    const wpScriptIdx = archiveHtml.indexOf('<script src="./wat-phnom-3d.js?v=1"></script>');
    expect(wpScriptIdx).toBeGreaterThan(0);
    expect(wpScriptIdx).toBeLessThan(headEnd);
    expect(archiveHtml).toContain('id="middle-3d-container" class="canvas-3d-box h-[300px] sm:h-[360px]"');
    expect(archiveHtml).toContain('window.createWatPhnomMonument(');
    expect(archiveHtml).toContain("data-mriver-tab=\"watphnom\"");
    expect(archiveHtml).toContain('four bronze Buddha statues');
    expect(archiveHtml).toContain('koki');
    expect(archiveHtml).toContain('Daun Penh & the Sacred Statues');
    expect(archiveHtml).toContain("label: 'Traditional date', value: '1372 CE'");
    expect(archiveHtml).toContain("label: 'Discovery in the story', value: 'Four bronze Buddhas + one stone image'");
    expect(archiveHtml).toContain('aria-label="Wat Phnom founding story facts"');
    expect(archiveHtml).toContain('.archive-fact-card dd');
    expect(archiveHtml).toContain('mid-wat-phnom');
    expect(archiveHtml).toContain('% MIDDLE_SHIFT_STEPS.length');
    expect(archiveHtml).toContain('href="./wat-phnom-3d.html"');
    expect(archiveHtml).toContain('href="./independence-monument-3d.html"');
  });

  it('features BOTH Wat Phnom and Independence Monument standalone on the front hero pages, sphere, spotlight & search', () => {
    expect(KHMER_SUBJECT_PAGES['wat-phnom-3d']?.href).toContain('subjects/wat-phnom-3d.html');
    expect(KHMER_SUBJECT_PAGES['independence-monument-3d']?.href).toContain('subjects/independence-monument-3d.html');
    expect(TICKER_HIGHLIGHTS.some((h) => h.id === 'wat-phnom-3d' && h.href.includes('wat-phnom-3d.html'))).toBe(true);
    expect(TICKER_HIGHLIGHTS.some((h) => h.id === 'independence-monument-3d' && h.href.includes('independence-monument-3d.html'))).toBe(true);

    const sphereHtml = readFileSync(resolve(root, 'public/hologram-navigation.html'), 'utf8');
    expect(sphereHtml).toContain("'wat-phnom-3d':");
    expect(sphereHtml).toContain("'independence-monument-3d':");
    expect(sphereHtml).toContain("['9', 'Explorers']");

    const indHtml = readFileSync(resolve(root, 'public/subjects/independence-monument-3d.html'), 'utf8');
    expect(indHtml).toContain('href="./wat-phnom-3d.html"');
    expect(indHtml).toContain('href="./cambodia-history.html"');

    const wpHits = searchCore('wat phnom');
    expect(wpHits[0]?.page.id).toBe('wat-phnom-3d');
    const indHits = searchCore('independence monument');
    expect(indHits[0]?.page.id).toBe('independence-monument-3d');
    const ppHits = searchCore('phnom penh');
    expect(ppHits[0]?.page.id).toBe('phnom-penh-3d');
  });
});
