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
    expect(arctic).toContain('right:0; top:-105px');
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
