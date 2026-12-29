import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { JSDOM, VirtualConsole } = require('jsdom') as {
  JSDOM: new (
    html: string,
    opts?: { url?: string; runScripts?: 'dangerously' | 'outside-only'; pretendToBeVisual?: boolean; virtualConsole?: unknown },
  ) => { window: Window & typeof globalThis };
  VirtualConsole: new () => { on: (event: string, cb: () => void) => void };
};

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const observatory = read('public/subjects/solar-system-observatory.html');
const photosynthesis = read('public/subjects/photosynthesis-lab.html');
const virtualLab = read('public/subjects/virtual-science-laboratory.html');
const labUtilities = read('public/subjects/science-lab-utilities.css');

describe('science WebGL fallbacks', () => {
  it('Helios Observatory: renderer failure shows an alert and never throws uncaught', () => {
    expect(observatory).toContain('id="observatory-fallback"');
    expect(observatory).toContain('role="alert"');
    expect(observatory).toContain('.observatory-fallback[hidden]');
    // Renderer creation is guarded, and init bails out after unhiding the
    // fallback instead of propagating the WebGL error into AppUI/animate.
    expect(observatory).toMatch(/try \{\s*\n\s*this\.renderer = new THREE\.WebGLRenderer/);
    expect(observatory.split('fallback.hidden = false')).toHaveLength(3);
    // The animation loop stays alive but skips rendering without a renderer.
    expect(observatory).toMatch(/update\(dt\) \{\s*\n\s*if \(!this\.renderer\) return;/);
  });

  it('Photosynthesis Lab: matchMedia is guarded and WebGL failure reads in plain language', () => {
    expect(photosynthesis).toContain("(typeof matchMedia==='function')&&matchMedia('(max-width: 900px)').matches");
    expect(photosynthesis).not.toContain('var isMobile=matchMedia(');
    expect(photosynthesis).toContain('3D UNAVAILABLE — WEBGL IS NOT ENABLED IN THIS BROWSER.');
  });

  it('Photosynthesis Lab (behavioral): without WebGL, boot ends on the friendly message, not a crash', () => {
    const vc = new VirtualConsole();
    vc.on('jsdomError', () => {});
    vc.on('error', () => {});
    // The engine + controls now load from shared vendor files; inline them
    // here in the same order a browser would execute the src scripts.
    const bundle = read('public/assets/vendor/photosynthesis-three-r147.min.js');
    const controls = read('public/assets/vendor/photosynthesis-orbitcontrols.js');
    const html = photosynthesis
      .replace('<script src="../assets/vendor/photosynthesis-three-r147.min.js"></script>', () => `<script>${bundle}</script>`)
      .replace('<script src="../assets/vendor/photosynthesis-orbitcontrols.js"></script>', () => `<script>${controls}</script>`);
    const dom = new JSDOM(html, {
      url: 'https://cmc.local/subjects/photosynthesis-lab.html',
      runScripts: 'dangerously',
      pretendToBeVisual: true,
      virtualConsole: vc,
    });
    const boot = dom.window.document.getElementById('bootMsg');
    // jsdom has no WebGL canvas: main() must reach the catch and leave the
    // readable fallback in place (bootMsg is only removed on success).
    expect(boot).not.toBeNull();
    expect(boot!.textContent).toContain('WEBGL IS NOT ENABLED');
    expect(boot!.textContent).not.toContain('matchMedia is not defined');
    dom.window.close();
  }, 30000);
});

describe('science payload cleanup', () => {
  it('Virtual Lab: dead microscope scale-bar DOM path is gone, canvas scale bar remains', () => {
    expect(virtualLab).not.toContain("getElementById('micro-scale-line')");
    expect(virtualLab).not.toContain("getElementById('micro-scale-bar')");
    expect(virtualLab).not.toContain('.micro-scale-line');
    expect(virtualLab).not.toContain('#micro-scale-bar');
    // The live scale bar is drawn on the eyepiece canvas.
    expect(virtualLab).toContain('function microDrawScaleBar');
    expect(virtualLab).toContain('microDrawScaleBar(ctx, size, pxPerUm)');
  });

  it('Virtual Lab utilities CSS stays scoped to the lab page', () => {
    // Built by scanning the whole repo it was 307KB for ~340 used
    // utilities; scoped to virtual-science-laboratory.html it is ~45KB.
    expect(labUtilities.length).toBeLessThan(60000);
    expect(labUtilities).toContain('tailwindcss v4.1.17');
    // A utility the lab definitely uses must survive the scoped build.
    expect(labUtilities).toContain('.inset-0');
  });

  it('Photosynthesis Lab loads its engine from shared vendor files', () => {
    expect(photosynthesis).toContain('<script src="../assets/vendor/photosynthesis-three-r147.min.js"></script>');
    expect(photosynthesis).toContain('<script src="../assets/vendor/photosynthesis-orbitcontrols.js"></script>');
    expect(photosynthesis.length).toBeLessThan(200000);
    expect(read('public/assets/vendor/photosynthesis-three-r147.min.js')).toContain('WebGLRenderer');
    expect(read('public/assets/vendor/photosynthesis-orbitcontrols.js')).toContain('OrbitControls');
  });
});
