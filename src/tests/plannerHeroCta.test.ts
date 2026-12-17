import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const hero = readFileSync(resolve('src/components/Hero.tsx'), 'utf8');

describe('planner shortcut in the homepage hero', () => {
  it('links directly to the teacher-gated TOEFL ITP Bi-Weekly Planner', () => {
    expect(hero).toContain('href="./biweek-planner/"');
    expect(hero).toContain('aria-label="Open TOEFL ITP Bi-Weekly Planner"');
    expect(hero).toContain('TOEFL ITP Bi-Weekly Planner');
    expect(hero).toContain('<CalendarDays className="h-4 w-4');
  });
});
