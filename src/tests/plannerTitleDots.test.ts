import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(__dirname, '..', '..');
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8');
const page = read('public/biweek-planner/index.html');
const appPlannerCard = read('src/components/BiWeekPlannerCard.tsx');

describe('TOEFL ITP planner hero branding', () => {
  it('keeps the planner heading as plain, accessible solid text', () => {
    expect(page).toContain('<h1 class="bp-title">');
    expect(page).toContain('<span class="bp-title-solid">TOEFL ITP</span>');
    expect(page).toContain('<span class="bp-title-solid">Bi-Weekly Planner</span>');
    expect(page).not.toContain('data-dot-gradient');
    expect(page).not.toContain('data-echo');
    expect(page).not.toContain('bp-title-echo');
    expect(page).not.toContain('bp-title-canvas');
    expect(page).not.toContain('title-dots.js" defer');
  });

  it('uses a solid Aii-blue title in both dark and light themes', () => {
    expect(page).toMatch(/\.bp-title-solid[\s\S]*?color:#3a8fce!important/);
    expect(page).toMatch(/html\[data-theme="light"\] \.bp-title-solid[\s\S]*?color:#155f9b!important/);
    expect(page).toMatch(/background:none!important/);
    expect(page).toMatch(/-webkit-text-fill-color:#3a8fce!important/);
  });

  it('uses the supplied Aii student image as cropped right-side hero art', () => {
    expect(appPlannerCard).not.toContain('aii-language-center-logo.png');
    expect(appPlannerCard).not.toContain('object-contain opacity-40');
    expect(page).toContain('<img class="bp-hero-photo" src="./img/aii-biweekly-hero.jpg"');
    expect(page).toContain('.bp-hero-photo');
    expect(page).toContain('object-position:right 35%');
    expect(page).toContain('.bp-hero-photo { width:52%; }');
    expect(page).toContain('margin-left:clamp(1rem,calc((100% - 88rem)/2),6rem)');
    expect(page).toContain('linear-gradient(90deg,var(--hero-bg)');
    expect(page).toContain('.bp-hero::before,html[data-theme="light"] .bp-hero::before');
    expect(page).toContain('html[data-theme="light"] .bp-hero::before { display:block;');
    expect(page).not.toContain('glass-hero-dark.jpg');
    expect(page).not.toContain('glass-hero-light.jpg');
    expect(page).not.toContain('img/dashboard-bg.png');
  });
});
