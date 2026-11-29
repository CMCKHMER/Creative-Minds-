import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NewsSidePanel } from '../components/NewsWindow';

const theme = readFileSync('src/holographic-theme.css', 'utf8');

describe('home news planet launcher', () => {
  it('replaces the large headline card with a clickable Earth globe', () => {
    const markup = renderToStaticMarkup(<NewsSidePanel onSeeAll={vi.fn()} />);
    expect(markup).toContain('cmc-news-earth-launch');
    expect(markup).toContain('viewBox="0 0 100 100"');
    expect(markup).toContain('Cambodia · Education');
    expect(markup).toContain('Open Cambodia education news');
    expect(markup).not.toContain('Refresh headlines');
    expect(markup).not.toContain('Khmer Times');
  });

  it('floats in the hero corner, spins slowly, and respects reduced-motion settings', () => {
    expect(theme).toContain('.cmc-news-earth-slot {');
    expect(theme).toContain('animation: cmc-earth-map-drift 42s linear infinite;');
    expect(theme).toContain('.cmc-news-earth-launch__continents,\n  .cmc-news-earth-launch__satellite { animation: none; }');
  });
});
