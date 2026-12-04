import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const page = readFileSync(resolve(root, 'src/components/BrainLoungePage.tsx'), 'utf8');
const css = readFileSync(resolve(root, 'src/components/brain-lounge-orbital.css'), 'utf8');
const board = readFileSync(resolve(root, 'src/components/LoungeLeaderboard.tsx'), 'utf8');

describe('Brain Lounge orbital light theme', () => {
  it('targets the real shelf, cartridges and leaderboard, not the hero or game stage', () => {
    expect(page).toContain("import './brain-lounge-orbital.css'");
    expect(page).toContain('brain-lounge-shelf');
    expect(page).toContain('data-genre={game.genre}');
    expect(page).toContain('data-status={game.status}');
    expect(board).toContain('brain-leaderboard-card');
    expect(css).toContain('html.light .brain-lounge-page .brain-cartridge');
    expect(css.split('/* Deep Space Command Center:')[0]).not.toContain('.cmc-board');
    expect(css).not.toContain('#brain-lounge-stage');
  });

  it('uses category-lit glass, atmospheric geometry and readable art labels', () => {
    for (const genre of ['Reflex', 'Strategy', 'Shooter', 'Deduction', 'Word']) expect(css).toContain(`data-genre="${genre}"`);
    expect(css).toContain('brain-lounge-shelf::after');
    expect(css).toContain('blur(18px) saturate(140%)!important');
    expect(css).toContain('brain-cartridge-status');
    expect(css).toContain('brain-difficulty-bolt.is-active');
  });

  it('keeps pointer, focus, reduced-motion and transparency support', () => {
    expect(css).toContain('pointer-events:auto!important');
    expect(css).toContain(':focus-visible');
    expect(css).toContain('prefers-reduced-motion:reduce');
    expect(css).toContain('prefers-reduced-transparency:reduce');
  });
});
