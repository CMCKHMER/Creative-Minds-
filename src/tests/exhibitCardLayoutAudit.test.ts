import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('3D exhibit card layout regressions', () => {
  it('keeps long Angkor hotspot content scrollable within viewport and stage bounds', () => {
    const html = read('public/subjects/angkor-wat-3d.html');
    const engine = read('public/subjects/angkor-wat-3d-engine.js');
    expect(html).toContain('#angkorHotspotCard');
    expect(html).toContain('max-height: calc(100dvh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom))');
    expect(html).toContain('#angkorHotspotCard { max-height: calc(100% - 8rem); }');
    expect(html).toContain('overflow-y: auto;');
    expect(engine).toContain('Math.min(w - cardW - 16, left)');
    expect(engine).toContain('h - cardH - 58');
  });

  it('measures the Phnom Penh card instead of positioning against a fixed-height guess', () => {
    const html = read('public/subjects/phnom-penh-3d.html');
    expect(html).toContain('#ppLandmarkCard');
    expect(html).toContain('max-height: calc(100dvh - 2rem - env(safe-area-inset-top) - env(safe-area-inset-bottom))');
    expect(html).toContain('const cw = cardEl.offsetWidth || 320;');
    expect(html).toContain('const ch = cardEl.offsetHeight || 195;');
    expect(html).toContain('host.clientHeight - ch - 12');
    expect(html).not.toContain('const cw = 320, ch = 195;');
  });

  it('retains explicit no-WebGL fallbacks across standalone interactive 3D exhibits', () => {
    const fallbacks: Array<[string, string]> = [
      ['public/subjects/angkor-wat-3d.html', 'angkorFallbackPanel'],
      ['public/subjects/cambodia-flag-3d.html', 'flagFallback'],
      ['public/subjects/independence-monument-3d.html', 'webgl-fallback'],
      ['public/subjects/national-museum-3d.html', 'scene-fallback'],
      ['public/subjects/phnom-penh-3d.html', 'ppFallbackBtns'],
      ['public/subjects/preah-vihear-3d.html', 'webgl-fallback-note'],
      ['public/subjects/wat-phnom-3d.html', 'scene-fallback'],
    ];
    for (const [path, marker] of fallbacks) {
      expect(read(path), `${path} should define its accessible fallback`).toContain(marker);
    }
    expect(read('public/subjects/cambodia-map-3d.html')).toContain('cambodia-spatial-map.js');
    expect(read('public/subjects/cambodia-spatial-map.js')).toContain('createSvgFallback');
    expect(read('public/subjects/royal-palace-3d.html')).toContain('createCanvas2DFallbackRenderer');
  });
});
