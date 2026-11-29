import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NewsSidePanel } from '../components/NewsWindow';

const theme = readFileSync('src/holographic-theme.css', 'utf8');
const hero = readFileSync('src/components/Hero.tsx', 'utf8');

describe('home news planet launcher', () => {
  it('renders a clickable Earth launcher instead of a headline card', () => {
    const markup = renderToStaticMarkup(<NewsSidePanel onSeeAll={vi.fn()} />);
    expect(markup).toContain('cmc-news-earth-launch');
    expect(markup).toContain('viewBox="0 0 100 100"');
    expect(markup).toContain('Cambodia · Education');
    expect(markup).toContain('Open Cambodia education news');
    expect(markup).not.toContain('Refresh headlines');
    expect(markup).not.toContain('Khmer Times');
  });

  it('floats in the hero corner, rotates slowly, and respects reduced-motion settings', () => {
    expect(hero).toContain('<div className="cmc-news-earth-slot">{sidePanel}</div>');
    expect(theme).toContain('.cmc-news-earth-slot {');
    expect(theme).toContain('animation: cmc-earth-map-drift 42s linear infinite;');
    expect(theme).toContain('.cmc-news-earth-launch__continents,\n  .cmc-news-earth-launch__satellite { animation: none; }');
  });
});
