import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(resolve('public/biweek-planner/index.html'), 'utf8');
const sharedTheme = readFileSync(resolve('public/assets/js/cmc-shared.js'), 'utf8');

describe('Bi-Weekly Planner premium dual-theme finish', () => {
  it('defines the requested midnight and academic light palettes in a final scoped layer', () => {
    const finish = page.split('PREMIUM ACADEMIC FINISH')[1]?.split('</style>')[0] ?? '';
    expect(finish).toContain('--bg:#070F1F');
    expect(finish).toContain('--planner-surface:#101F35');
    expect(finish).toContain('--planner-blue:#329DFF');
    expect(finish).toContain('--planner-cyan:#28D9E8');
    expect(finish).toContain('--planner-ink:#EDF5FF');
    expect(finish).toContain('html[data-theme="light"]');
    expect(finish).toContain('--bg:#F4F7FC');
    expect(finish).toContain('--planner-surface:#fff');
    expect(finish).toContain('--planner-blue:#1769C2');
    expect(finish).toContain('--planner-edge:#DCE5F0');
  });

  it('keeps the existing shared theme preference and makes cards, filters and focus states theme-aware', () => {
    expect(sharedTheme).toContain("var THEME_MASTER = 'cmc-theme'");
    expect(sharedTheme).toContain("localStorage.setItem(THEME_MASTER");
    const finish = page.split('PREMIUM ACADEMIC FINISH')[1]?.split('</style>')[0] ?? '';
    expect(finish).toContain('#weekly-study-plan #schedule-grid .week-card');
    expect(finish).toContain('#planner-resources .grid > .glass');
    expect(finish).toContain('.filter-btn.active');
    expect(finish).toContain(':focus-visible');
    expect(finish).toContain('prefers-reduced-motion:reduce');
    expect(finish).toContain('prefers-reduced-transparency:reduce');
  });

  it('retains the existing hero content, weekly schedule, book guidance and navigation', () => {
    expect(page).toContain('<img class="bp-hero-photo" src="./img/aii-biweekly-hero.jpg"');
    expect(page).toContain('<span class="bp-title-solid">TOEFL ITP</span>');
    expect(page).toContain('<span class="bp-title-solid">Bi-Weekly Planner</span>');
    expect(page).toContain('id="weekly-study-plan"');
    expect(page).toContain('id="schedule-grid"');
    expect(page).toContain('ETS TOEFL ITP Official Guide');
    expect(page).toContain("Teacher's Tip");
    expect(page).toContain('class="bp-topbtn" href="https://cmckhmer.github.io/Creative-Minds-/"');
    expect(page).toContain('teacher-gate.js');
    expect(page).toContain('data-file=');
  });
});
