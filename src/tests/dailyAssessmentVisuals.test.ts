import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const component = readFileSync('src/components/DailyAssessmentCard.tsx', 'utf8');
const theme = readFileSync('src/holographic-theme.css', 'utf8');

describe('Daily Student Assessment visual surfaces', () => {
  it('marks the assessment intro, preview, rows and launch controls as 3D glass targets', () => {
    expect(component).toContain('cmc-daily-assessment__intro');
    expect(component).toContain('cmc-daily-assessment__preview');
    expect(component).toContain('cmc-daily-assessment__row');
    expect(component).toContain('cmc-daily-assessment__launch');
  });

  it('provides smoked-glass depth and a light-theme counterpart', () => {
    expect(theme).toContain('.cmc-app .cmc-page-body #daily-assessment .cmc-daily-assessment__preview');
    // Depth comes from the border, the gradient face and the 3D transform.
    // The backdrop blur used to be here too, but a backdrop-filter re-samples
    // the WebGL sphere behind the page and comes back stair-stepped, so the
    // panels must not blur what is behind them any more.
    expect(theme).toContain('transform: perspective(1250px) rotateY(-2deg) translateZ(16px);');
    expect(theme).not.toContain('backdrop-filter: blur(18px) saturate(145%) !important;');
    expect(theme).toContain('box-shadow: var(--cmc-specular), var(--cmc-card-glow) !important;');
    expect(component).toContain('cmc-daily-assessment__launch cmc-btn-primary');
    expect(theme).toContain('html.light .cmc-app .cmc-page-body #daily-assessment .cmc-daily-assessment__row');
    expect(theme).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
