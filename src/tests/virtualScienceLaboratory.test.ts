import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(path), 'utf8');
const lab = read('public/subjects/virtual-science-laboratory.html');
const labCss = read('public/subjects/science-lab.css');
const sciencePage = read('public/subjects/science.html');

describe('standalone Virtual Science Laboratory integration', () => {
  it('adds the lab as a separate page and links it from the Science hero, navigation and collection', () => {
    expect(sciencePage).toContain('href="./virtual-science-laboratory.html"');
    expect(sciencePage).toContain('Launch Virtual Science Lab');
    expect(sciencePage).toContain('Enter the Virtual Science Laboratory');
    expect(lab).toContain('Virtual Science Laboratory · Creative Minds Cambodia');
    expect(lab).toContain('href="./science.html"');
  });

  it('reuses the CMC light/dark preference, persists it and syncs changes from other tabs', () => {
    expect(lab).toContain("localStorage.getItem('cmc-theme')");
    expect(lab).toContain("localStorage.setItem('cmc-theme'");
    expect(lab).toContain("event.key === 'cmc-theme'");
    expect(lab).toContain('id="lab-theme-toggle"');
    expect(labCss).toContain('html.light');
  });

  it('uses local Three.js, keeps zoom available and reports WebGL failures accessibly', () => {
    expect(lab).toContain('src="../assets/vendor/three-r128.min.js"');
    expect(lab).toContain('src="./science-thermal-physics.js"');
    expect(lab).not.toContain('cdnjs.cloudflare.com/ajax/libs/three.js');
    expect(lab).toContain('href="./science-lab-utilities.css"');
    expect(lab).not.toContain('cdn.tailwindcss.com');
    expect(lab).not.toContain('user-scalable=no');
    expect(lab).toContain('id="lab-renderer-fallback"');
    expect(lab).toContain('role="alert"');
    expect(lab).toContain("activeElement.matches('input, textarea, select, [contenteditable=\"true\"]')");
  });

  it('preserves the lab activities and science navigation without relying on body-wide touch locks', () => {
    for (const item of ['Lab Dashboard', 'Start Experiment', 'Scientific Equipment', 'Experiment Journal', 'Safety Training']) {
      expect(lab).toContain(item);
    }
    expect(lab).not.toMatch(/body, html \{[^}]*touch-action:\s*none/s);
    expect(labCss).toContain('#canvas-container canvas { touch-action:none');
  });
});
