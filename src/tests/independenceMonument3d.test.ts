// @vitest-environment node
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const root = process.cwd();

function makeMock2dContext() {
  const ops = { fillRect: 0, arc: 0, stroke: 0 };
  return {
    ops,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    fillRect() { ops.fillRect++; },
    beginPath() {},
    arc() { ops.arc++; },
    fill() {},
    moveTo() {},
    lineTo() {},
    stroke() { ops.stroke++; },
  };
}

function bootThreeWithMonument(withCanvas = true) {
  const ctx2dList: ReturnType<typeof makeMock2dContext>[] = [];
  const sandbox: Record<string, unknown> = {
    console,
    Math,
    Date,
    setTimeout,
    clearTimeout,
    performance: { now: () => 0 },
    document: withCanvas
      ? {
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
  const monCode = readFileSync(resolve(root, 'public/subjects/independence-monument-3d.js'), 'utf8');
  vm.runInContext(threeCode, ctx, { filename: 'three-r128.min.js' });
  vm.runInContext(monCode, ctx, { filename: 'independence-monument-3d.js' });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { win: sandbox as any, ctx2dList };
}

describe('independence-monument-3d.js canonical detail pass (Three.js r128)', () => {
  it('builds procedural stone textures (r128 sRGBEncoding) + 3-level LOD monument with hover outline, day/night mode, and 5 hotspots', () => {
    const { win, ctx2dList } = bootThreeWithMonument(true);
    const { THREE } = win;
    expect(typeof win.createIndependenceMonument).toBe('function');

    const monument = win.createIndependenceMonument({ night: false, hotspots: true, mediumDistance: 9.5, distantDistance: 21.0 });
    expect(monument).toBeTruthy();
    expect(monument.userData.independenceMonument).toBe(true);

    // Procedural color + bump CanvasTextures generated cleanly with r128 encoding
    expect(ctx2dList).toHaveLength(2);
    expect(ctx2dList[0].ops.arc).toBe(1500);
    expect(ctx2dList[1].ops.fillRect).toBeGreaterThan(9000);
    expect(monument.userData.materials.stone.map).toBeTruthy();
    expect(monument.userData.materials.stone.bumpMap).toBeTruthy();
    expect(monument.userData.materials.stone.map.encoding).toBe(THREE.sRGBEncoding);

    const lod = monument.userData.lod;
    expect(lod).toBeInstanceOf(THREE.LOD);
    expect(lod.levels).toHaveLength(3);
    expect(lod.levels.map((l: { distance: number }) => l.distance)).toEqual([0, 9.5, 21.0]);

    // Close LOD carries richer geometry than medium & distant (vertical fins + 4 Naga tiers + 26-seg lathe bud)
    const countMeshes = (obj: { traverse: (fn: (c: { isMesh?: boolean }) => void) => void }) => {
      let n = 0;
      obj.traverse((c) => { if (c.isMesh) n++; });
      return n;
    };
    const closeCount = countMeshes(lod.levels[0].object);
    const mediumCount = countMeshes(lod.levels[1].object);
    const distantCount = countMeshes(lod.levels[2].object);
    expect(closeCount).toBeGreaterThan(mediumCount);
    expect(mediumCount).toBeGreaterThan(distantCount);

    // Fits flush on the Phnom Penh roundabout at scale 0.10
    monument.scale.setScalar(0.10);
    const box = new THREE.Box3().setFromObject(monument);
    const size = box.getSize(new THREE.Vector3());
    expect(size.y).toBeGreaterThan(1.25);
    expect(size.y).toBeLessThan(1.45);
    expect(size.x).toBeLessThan(1.60);

    // Hover toggles cyan tier outline + gold accent without turning stone masonry gold
    const dayStoneHex = monument.userData.materials.stone.color.getHex();
    win.setIndependenceMonumentHover(monument, true);
    expect(monument.userData.outlineGroup.visible).toBe(true);
    expect(monument.userData.materials.cyan.opacity).toBeGreaterThan(0.5);
    expect(monument.userData.materials.stone.color.getHex()).toBe(dayStoneHex);
    win.setIndependenceMonumentHover(monument, false);
    expect(monument.userData.outlineGroup.visible).toBe(false);

    // Day / Night archive mode shifts stone masonry darker with subtle upward emissive glow
    win.setIndependenceMonumentArchiveMode(monument, true);
    expect(monument.userData.materials.stone.color.getHex()).toBe(0x6f3b2a);
    expect(monument.userData.materials.stone.emissiveIntensity).toBeGreaterThan(0);
    win.setIndependenceMonumentArchiveMode(monument, false);
    expect(monument.userData.materials.stone.color.getHex()).toBe(0xa5654a);
    expect(monument.userData.materials.stone.emissiveIntensity).toBe(0);

    // 5 educational hotspots start hidden and toggle cleanly
    const hotspots = monument.userData.hotspotMeshes;
    expect(hotspots).toHaveLength(5);
    expect(hotspots.map((m: { userData: { id: string } }) => m.userData.id)).toEqual([
      'design', 'architect', 'independence', 'ornament', 'ceremonies',
    ]);
    expect(hotspots.every((m: { visible: boolean }) => m.visible === false)).toBe(true);
    win.setIndependenceMonumentHotspotsVisible(monument, true);
    expect(hotspots.every((m: { visible: boolean }) => m.visible === true)).toBe(true);

    // Camera target returns finite 3/4 approach vectors
    const cam = win.getIndependenceMonumentCameraTarget(monument);
    expect(Number.isFinite(cam.position.x)).toBe(true);
    expect(cam.position.y).toBeGreaterThan(cam.target.y);
  });

  it('replaceIndependenceMonument swaps an existing placeholder gracefully even without a 2D canvas', () => {
    const { win } = bootThreeWithMonument(false);
    const { THREE } = win;
    const scene = new THREE.Scene();
    const placeholder = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshBasicMaterial());
    placeholder.name = 'IndependenceMonumentPlaceholder';
    placeholder.position.set(-0.9, 0.08, 3.6);
    placeholder.scale.setScalar(0.1);
    placeholder.userData = { hotspotId: 'independence-monument', customTag: 'roundabout' };
    scene.add(placeholder);

    const replaced = win.replaceIndependenceMonument(scene, {
      placeholderName: 'IndependenceMonumentPlaceholder',
      night: true,
    });
    expect(replaced).toBeTruthy();
    expect(scene.getObjectByName('IndependenceMonumentPlaceholder')).toBeUndefined();
    expect(replaced.position.x).toBeCloseTo(-0.9, 5);
    expect(replaced.position.z).toBeCloseTo(3.6, 5);
    expect(replaced.userData.customTag).toBe('roundabout');
    expect(replaced.userData.id).toBe('independence-monument');
    expect(replaced.userData.archiveNight).toBe(true);
    expect(replaced.userData.lod.levels[1].distance).toBeCloseTo(3.0, 4);
  });

  it('wires the canonical module in <head> of both phnom-penh-3d.html and khmer-time-archive.html', () => {
    for (const rel of ['public/subjects/phnom-penh-3d.html', 'public/subjects/khmer-time-archive.html']) {
      const html = readFileSync(resolve(root, rel), 'utf8');
      const head = html.slice(0, html.indexOf('</head>'));
      expect(head).toContain('./independence-monument-3d.js?v=1');
      expect(html).toContain('window.createIndependenceMonument');
      expect(html).toContain('setIndependenceMonumentArchiveMode');
      expect(html).toContain('.lod.update(');
    }

    const ppHtml = readFileSync(resolve(root, 'public/subjects/phnom-penh-3d.html'), 'utf8');
    expect(ppHtml).toContain('setIndependenceMonumentHover');
    expect(ppHtml).toContain('setIndependenceMonumentHotspotsVisible');
    expect(ppHtml).toContain('ppDrawerHotspotsWrap');
  });
});
