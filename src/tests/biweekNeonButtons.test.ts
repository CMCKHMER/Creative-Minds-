import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const planner = readFileSync('public/biweek-planner/index.html', 'utf8');
const invite = readFileSync('public/biweek-planner/student-invite.js', 'utf8');
const teacherGate = readFileSync('public/biweek-planner/teacher-gate.js', 'utf8');

describe('bi-weekly planner neon glass buttons', () => {
  it('gives every hub button the light-blue glass 3D treatment in both themes', () => {
    expect(planner).toContain('Neon glass 3D buttons — bi-weekly planner hub (both themes)');
    // Shared glass base: drill rows, filter pills, top buttons, theme
    // toggle, share/results tiles and the hero-video pill.
    expect(planner).toContain('.drill-btn,.filter-btn,.bp-topbtn,.theme-toggle,#weekly-study-plan :is(.bp-share,.bp-results),.bp-hero-video-pill{');
    // Light-theme counterparts ride on the page's data-theme mechanism.
    expect(planner).toContain('html[data-theme="light"] .drill-btn');
    expect(planner).toContain('html[data-theme="light"] #weekly-study-plan .bp-test-row{background:transparent');
    // 3D definition: hard shelf + inset highlights + neon glow.
    expect(planner).toContain('0 4px 0 #0369a1');
    expect(planner).toContain('0 4px 0 #38bdf8');
    expect(planner).toContain('inset 0 1px 0 rgba(255,255,255,.95)');
    // Shine sweep on hover/press.
    expect(planner).toContain('background-position:-35% 0,0 0,0 0');
    expect(planner).toContain('linear-gradient(115deg,transparent 42%,rgba(255,255,255,.40) 50%,transparent 58%) 135% 0/260% 100% no-repeat');
    expect(planner).toContain('linear-gradient(115deg,transparent 42%,rgba(255,255,255,.70) 50%,transparent 58%) 135% 0/260% 100% no-repeat');
    // Icon tiles + go-arrow join the same neon family.
    expect(planner).toContain('#weekly-study-plan .drill-btn .btn-ic{');
    expect(planner).toContain('.drill-btn .btn-go{color:#7dd3fc');
    // Active filter pill is solid neon in both themes.
    expect(planner).toContain('.filter-btn.active{');
    expect(planner).toContain('linear-gradient(150deg,#7dd3fc,#38bdf8 55%,#0284c7)');
    // Disabled drills stay flat/muted — no neon.
    expect(planner).toContain('#weekly-study-plan .drill-btn.disabled{');
    expect(planner).toContain('#weekly-study-plan .drill-btn.disabled .btn-ic{');
    // Braces balance inside the appended block (cheap CSS sanity).
    const start = planner.indexOf('Neon glass 3D buttons');
    const block = planner.slice(start, planner.indexOf('</style>', start));
    const open = [...block].filter((c) => c === '{').length;
    const close = [...block].filter((c) => c === '}').length;
    expect(open).toBeGreaterThan(15);
    expect(open).toBe(close);
  });

  it('restyles the student-invite CTA button to match', () => {
    expect(invite).toContain('linear-gradient(150deg,#7dd3fc,#38bdf8 55%,#0284c7)');
    expect(invite).toContain('0 5px 0 #0369a1');
    expect(invite).toContain(' .ci-btn:not(:disabled):hover{transform:translateY(-2px);background-position:-35% 0,0 0,0 0');
    // The old violet gradient is gone.
    expect(invite).not.toContain('#c4b5fd');
  });

  it('gives the teacher-gate sign-in CTA the same neon treatment', () => {
    expect(teacherGate).toContain('linear-gradient(150deg,#7dd3fc,#38bdf8 55%,#0284c7)');
    expect(teacherGate).not.toContain('#c4b5fd');
  });
});
