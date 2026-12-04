import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const page = readFileSync(resolve(process.cwd(), 'src/components/LearningGamesPage.tsx'), 'utf8');
const css = readFileSync(resolve(process.cwd(), 'src/components/play-lab-orbital.css'), 'utf8');

describe('Play Lab orbital light theme', () => {
  it('targets the actual library, skills and filters without restyling the hero or gameplay', () => {
    expect(page).toContain("import './play-lab-orbital.css'");
    expect(page).toContain('play-lab-environment');
    expect(page).toContain('data-skill={game.skill}');
    expect(page).toContain('play-lab-filters');
    expect(css).toContain('.play-lab-game');
    expect(css).not.toContain('.cmc-board');
    expect(css).not.toContain('#game-playground');
    for (const skill of ['Reading', 'Vocabulary', 'Grammar', 'Listening', 'Speaking', 'Early literacy']) expect(css).toContain(`data-skill="${skill}"`);
  });

  it('provides scoped glass, orbital atmosphere and accessible interaction states', () => {
    expect(css).toContain('.play-lab-environment::after');
    expect(css).toContain('blur(18px) saturate(140%)!important');
    expect(css).toContain('pointer-events:auto!important');
    expect(css).toContain('[aria-selected="true"]');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion:reduce');
    expect(css).toContain('prefers-reduced-transparency:reduce');
  });
});
