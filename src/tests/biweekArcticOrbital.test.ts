import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const planner = readFileSync(resolve(process.cwd(), 'public/biweek-planner/index.html'), 'utf8');
const arctic = planner.split('/* ARCTIC ORBITAL')[1].split('</style>')[0];

describe('Arctic Orbital study plan', () => {
  it('scopes its surfaces and subject accents to the light theme', () => {
    for (const subject of ['orientation', 'listening', 'structure', 'reading']) {
      expect(arctic).toContain(`html[data-theme="light"] #weekly-study-plan .week-card[data-cat="${subject}"]`);
      expect(planner).toContain(`cat:'${subject}'`);
    }
    expect(arctic).toContain('html[data-theme="light"] #weekly-study-plan #featured-week .week-card');
    expect(arctic).toContain('#weekly-study-plan::after');
    expect(arctic).toContain('width:min(64vw,700px)');
    expect(arctic).toContain('blur(18px) saturate(140%)');
    expect(arctic).toContain('rgba(var(--ao-rgb),.25)');
  });

  it('keeps labels readable and supports focus, reduced motion and transparency', () => {
    expect(arctic).toContain('overflow:visible; -webkit-line-clamp:unset');
    expect(arctic).toContain(':focus-visible');
    expect(arctic).toContain('@media (prefers-reduced-motion:reduce)');
    expect(arctic).toContain('@media (prefers-reduced-transparency:reduce)');
  });

  it('exposes and updates the active filter state', () => {
    expect(planner).toContain('aria-label="Filter study plan by subject"');
    expect(planner).toContain('data-filter="all" aria-pressed="true"');
    expect(planner).toContain("b.setAttribute('aria-pressed',String(b===btn))");
  });
});

describe('Arctic Orbital page surfaces', () => {
  const pageStyles = planner.split('/* Arctic Orbital — carry')[1].split('</style>')[0];

  it('extends the light palette to resources, advisory and footer without modifying the hero', () => {
    expect(planner).toContain('id="planner-resources"');
    for (const selector of ['#planner-resources .glass', '.hud-alert', '.hud-footer']) {
      expect(pageStyles).toContain(selector);
    }
    expect(pageStyles).not.toContain('.bp-hero');
    expect(pageStyles).toContain('html[data-theme="light"]');
    expect(pageStyles).toContain('prefers-reduced-motion:reduce');
    expect(pageStyles).toContain('prefers-reduced-transparency:reduce');
  });

  it('provides room for lesson names without changing the outer card grid', () => {
    expect(arctic).toContain('#schedule-grid .drill-grid { grid-template-columns:minmax(0,1fr); }');
    expect(arctic).toContain('word-break:normal; overflow-wrap:normal');
    expect(planner).toContain('id="schedule-grid"');
  });
});
