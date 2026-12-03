import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = readFileSync('src/components/home-news-layout.css', 'utf8');
const news = readFileSync('src/components/NewsWindow.tsx', 'utf8');

describe('home news and shortcut spacing', () => {
  it('moves the desktop news launcher inside the rail with space for the orb and its outer ring', () => {
    expect(css).toContain('var(--cmc-rail-size, 88px) + 22px');
    expect(css).toContain('cmc-news-earth-slot--sphere');
    expect(css).toContain('@media (max-width: 620px)');
    expect(css).toContain('var(--cmc-home-header-bottom, 128px)');
    expect(css).toContain('--cmc-rail-top: max(');
    expect(css).toContain('cmc-intelligence-identity');
    expect(css).toContain('@media (max-height: 700px)');
  });
  it('keeps the status text accessible while decorative glyphs fall gently', () => {
    expect(news).toContain('aria-label={`Open Cambodia education news, ${countLabel.toLowerCase()}`}');
    expect(news).toContain('className="cmc-news-matrix" aria-hidden="true"');
    expect(news).toContain('<MatrixText text={countLabel} />');
    expect(css).toContain('@keyframes cmc-news-matrix-fall');
    expect(css).toContain('prefers-reduced-motion: reduce');
    expect(css).toContain('.cmc-news-matrix__glyph { animation: none; }');
    expect(css).toContain('html.light .cmc-app');
  });
});
