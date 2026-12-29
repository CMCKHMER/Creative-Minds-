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
    const dom = new JSDOM(photosynthesis, {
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
