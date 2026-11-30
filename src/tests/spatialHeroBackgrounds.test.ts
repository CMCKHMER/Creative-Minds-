import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const hero = readFileSync('src/components/Hero.tsx', 'utf8');
const glassPage = readFileSync('src/components/GlassPage.tsx', 'utf8');
const features = readFileSync('src/components/FeaturesBento.tsx', 'utf8');
const glassCss = readFileSync('src/glass.css', 'utf8');
const indexCss = readFileSync('src/index.css', 'utf8');
const futureCss = readFileSync('src/future-learning.css', 'utf8');

describe('spatial pages use the new theme instead of legacy photo backdrops', () => {
  it('removes legacy photos from the home and page hero markup', () => {
    expect(hero).not.toContain('cmc-hero-art-img');
    expect(glassPage).not.toContain('cmc-board-art');
    expect(glassCss).not.toContain('glass-hero-dark.jpg');
    expect(glassCss).not.toContain('glass-hero-light.jpg');
  });

  it('removes the full-bleed workshop photo and its old dark/light veils', () => {
    expect(features).not.toContain('features-bento-renaissance.webp');
    expect(features).not.toContain('cmc-bento-photo');
    expect(features).not.toContain('cmc-bento-veil');
    expect(indexCss).not.toContain('cmc-bento-photo');
    expect(indexCss).not.toContain('cmc-bento-veil');
    expect(futureCss).not.toContain('cmc-bento-veil');
    expect(futureCss).not.toContain('cmc-hero-art-img');
  });

  it('keeps the newer CSS spatial scene intact', () => {
    expect(hero).toContain('<HeroSceneV2 />');
    expect(hero).toContain('cmc-hero-art');
    expect(indexCss).toContain('.cmc-bento-glow');
  });
});
