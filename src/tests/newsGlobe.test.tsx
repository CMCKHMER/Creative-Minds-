import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { NewsSidePanel } from '../components/NewsWindow';

const theme = readFileSync('src/holographic-theme.css', 'utf8');
const app = readFileSync('src/App.tsx', 'utf8');

describe('home news planet launcher', () => {
  it('renders a clickable Earth launcher instead of a headline card', () => {
    const markup = renderToStaticMarkup(<NewsSidePanel onSeeAll={vi.fn()} />);
    expect(markup).toContain('cmc-news-earth-launch');
    expect(markup).toContain('viewBox="0 0 100 100"');
    expect(markup).toContain('cmc-news-earth-launch__grid');
    expect(markup).toContain('cmc-news-earth-launch__satellite');
    expect(markup).toContain('cmc-news-matrix__glyph');
    expect(markup).toContain('aria-hidden="true"');
    expect(markup).toContain('Open Cambodia education news');
    expect(markup).not.toContain('Refresh headlines');
    expect(markup).not.toContain('Khmer Times');
  });

  it('floats in the hero corner, rotates slowly, and respects reduced-motion settings', () => {
    expect(app).toContain('cmc-news-earth-slot--sphere');
    expect(theme).toContain('.cmc-news-earth-slot {');
    expect(theme).toContain('top: clamp(146px, 20vh, 190px);');
    expect(theme).toContain('animation: cmc-earth-map-drift 42s linear infinite;');
    expect(theme).toContain('animation: cmc-earth-grid-scan 8s ease-in-out infinite alternate;');
    expect(theme).toContain('animation: cmc-earth-orbit-spin 16s linear infinite;');
    expect(theme).toContain('.cmc-news-earth-launch__grid {');
    expect(theme).toContain('.cmc-news-earth-launch__satellite::before {');
    expect(theme).toContain('cmc-news-earth-launch__planet,\n  .cmc-news-earth-launch__continents');
  });
});
