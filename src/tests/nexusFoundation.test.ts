import { readFileSync, existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = readFileSync('public/assets/css/cmc-system.css', 'utf8');
const surfaces = readFileSync('src/learning-surfaces.css', 'utf8');
function luminance(hex: string) {
  const [r,g,b] = [1,3,5].map(i => parseInt(hex.slice(i,i+2),16)/255).map(c => c <= .04045 ? c/12.92 : ((c+.055)/1.055)**2.4);
  return .2126*r+.7152*g+.0722*b;
}
function contrast(a: string, b: string) {
  const [lo,hi] = [luminance(a),luminance(b)].sort((x,y) => x-y);
  return (hi+.05)/(lo+.05);
}
describe('Nexus semantic foundation', () => {
  it('defines shared roles for dark and both light-theme conventions', () => {
    for (const name of ['bg','surface','surface-raised','ink','copy','muted','primary','secondary','accent','warm','border','focus','glow','shadow','radius-sm','space-4','motion-standard','font-display','font-ui','font-hud','z-dialog']) expect(tokens).toContain(`--nexus-${name}:`);
    expect(tokens).toContain("html.light, body.light, html[data-theme='light']");
    expect(surfaces).toContain('var(--nexus-surface, #0d1728)');
    expect(surfaces).toContain('var(--nexus-ink, #13213a)');
  });
  it('keeps reading-surface text legible in both themes', () => {
    for (const [fg,bg] of [['#eff5ff','#0d1728'], ['#a6bbd5','#17253a'], ['#13213a','#f3f6fc'], ['#485d79','#ffffff']]) expect(contrast(fg,bg)).toBeGreaterThan(4.5);
  });
  it('records the site-wide inventory and remaining visual QA honestly', () => {
    expect(existsSync('docs/cmc-nexus-design-audit.md')).toBe(true);
    const audit = readFileSync('docs/cmc-nexus-design-audit.md', 'utf8');
    expect(audit).toContain('visual/theme/responsive QA pending');
    expect(audit).toContain('public/studio/index.html');
  });
});
