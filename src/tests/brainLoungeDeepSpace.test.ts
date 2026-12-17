import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/components/brain-lounge-orbital.css'), 'utf8');
const dark = css.split('/* Deep Space Command Center:')[1]?.split('/* Matching daylight finish for the Brain Lounge network/infrastructure footer. */')[0];

describe('Brain Lounge Deep Space Command Center', () => {
  it('scopes the dark material and atmosphere to the Brain Lounge route', () => {
    expect(dark).toContain('html:not(.light) .cmc-app[data-route="brain-lounge"]');
    expect(dark).toContain('.brain-lounge-shelf::before');
    expect(dark).toContain('.brain-lounge-shelf::after');
    expect(dark).toContain('.cmc-network-footer::before');
    expect(dark).toContain('.brain-cartridge');
    expect(dark).toContain('.brain-leaderboard-card');
    expect(dark).toContain('.cmc-network-hub__node');
    expect(dark).not.toContain('html.light');
  });

  it('adds a scoped light-mode footer surface with readable copy and cards', () => {
    const light = css.slice(css.indexOf('/* Matching daylight finish for the Brain Lounge network/infrastructure footer. */'));
    expect(light).toContain('html.light .cmc-app[data-route="brain-lounge"] .cmc-network-footer');
    expect(light).toContain('linear-gradient(180deg, #f8fbff, #eaf1f8 55%, #f2f6fb) !important');
    expect(light).toContain('.cmc-footer-link-card');
    expect(light).toContain('color: #4a617b !important');
  });

  it('preserves sphere compositing while providing hover, focus and preference fallbacks', () => {
    expect(dark).not.toContain('backdrop-filter:blur');
    expect(dark).toContain('pointer-events:auto!important');
    expect(dark).toContain('transform:translateY(-4px)');
    expect(dark).toContain(':focus-visible');
    expect(dark).toContain('prefers-reduced-motion:reduce');
    expect(dark).toContain('prefers-reduced-transparency:reduce');
  });
});
