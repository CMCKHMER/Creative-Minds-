import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve('src/deep-space-command.css'), 'utf8');
const main = readFileSync(resolve('src/main.tsx'), 'utf8');
const planner = readFileSync(resolve('public/biweek-planner/index.html'), 'utf8');

describe('Deep Space shared command surfaces', () => {
  it('scopes the main theme to dark routes and avoids the protected exercise surfaces', () => {
    expect(main).toContain('import "./deep-space-command.css"');
    expect(css).toContain('html:not(.light)');
    expect(css).toContain(':not([data-learning-surface])');
    expect(css).toContain('.play-lab-game');
    expect(css).not.toContain('#game-playground');
    expect(css).not.toContain('backdrop-filter:blur');
    expect(css).toContain('prefers-reduced-motion:reduce');
  });
  it('scopes planner hub styling to the dark theme and retains preference fallbacks', () => {
    const dark = planner.split('/* Deep Space Command Center for the planner hub only')[1].split('</style>')[0];
    expect(dark).toContain('html[data-theme="dark"] #weekly-study-plan');
    expect(dark).toContain('#planner-resources');
    expect(dark).toContain('prefers-reduced-transparency:reduce');
    expect(dark).not.toContain('html[data-theme="light"]');
  });
});
