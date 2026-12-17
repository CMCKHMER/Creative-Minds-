import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const theme = readFileSync('src/light-mode-repair.css', 'utf8');
const galaxy = readFileSync('public/assets/css/cmc-galaxy.css', 'utf8');

describe('light-mode page surfaces and pop-out cards', () => {
  it('gives all page routes a readable light page shell over the dark sphere', () => {
    expect(theme).toContain('html.light .cmc-app .cmc-world-panel--page');
    expect(theme).toContain('background: linear-gradient(145deg, rgba(249, 252, 255, .97), rgba(235, 243, 251, .96)) !important');
    expect(theme).toContain(':is(.cmc-page-body, .cmc-world-panel--standalone) :is([class*="bg-slate-950"]');
    expect(theme).toContain(':not([data-keep-dark]):not([data-keep-dark] *)');
  });

  it('re-themes the sphere destination smart card for light mode', () => {
    expect(galaxy).toContain('html.light #panel .destination-card');
    expect(galaxy).toContain('html.light #panel .destination-card-description');
    expect(galaxy).toContain('html.light #panel .destination-explore');
    expect(galaxy).toContain('background: linear-gradient(120deg, #168bdb, #5a6fd6)');
  });

  it('keeps the interactive demo visible as light-mode page content', () => {
    const demo = readFileSync('src/components/InteractiveShowcase.tsx', 'utf8');
    expect(demo).toContain('id="interactive-demo"');
    expect(demo).toContain('Choose an included example response:');
    expect(demo).toContain('Worksheet layout preview');
  });
});
