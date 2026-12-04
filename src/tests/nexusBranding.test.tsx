import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync, readFileSync } from 'node:fs';
import { IntelligenceOverlay } from '../components/IntelligenceOverlay';

describe('CMC NEXUS visual identity', () => {
  it('renders the new lockup and preserves real destination links', () => {
    const html = renderToStaticMarkup(<IntelligenceOverlay />);
    expect(html).toContain('cmc-intelligence-brand-small">CMC');
    expect(html).toContain('cmc-intelligence-brand-name">NEXUS');
    expect(html).toContain('THE EDUCATION INTERNET');
    expect(html).toContain('A Living Universe for Learning');
    for (const id of ['teacher-tools','kid-grades','resources','toefl-junior-assessments','toefl-ibt-mock','live-results']) expect(html).toContain(`href="#${id}"`);
  });
  it('ships local fonts and separates branding, UI and HUD typography', () => {
    const css = readFileSync('public/assets/css/cmc-nexus-fonts.css', 'utf8');
    for (const font of ['sora-latin-800','inter-latin-400','inter-latin-600','space-mono-latin-400','space-mono-latin-700']) {
      expect(css).toContain(font);
      expect(existsSync(`public/assets/fonts/${font}.woff2`)).toBe(true);
    }
    const type = readFileSync('src/components/nexus-typography.css', 'utf8');
    for (const token of ['CMC Sora','--font-sans','--holo-mono','--cmc-home-header-bottom','html.light']) expect(type).toContain(token);
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('<title>CMC NEXUS | A Living Universe for Learning</title>');
    expect(html).toContain('assets/css/cmc-nexus-fonts.css');
    expect(readFileSync('public/hologram-navigation.html','utf8')).toContain('assets/css/cmc-nexus-fonts.css');
  });
});
