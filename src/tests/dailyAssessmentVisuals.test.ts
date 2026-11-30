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
    expect(theme).toContain('backdrop-filter: blur(18px) saturate(145%) !important;');
    expect(theme).toContain('transform: perspective(1250px) rotateY(-2deg) translateZ(16px);');
    expect(theme).toContain('0 7px 0 rgba(7,76,102,.78)');
    expect(theme).toContain('html.light .cmc-app .cmc-page-body #daily-assessment .cmc-daily-assessment__row');
    expect(theme).toContain('@media (prefers-reduced-motion: reduce)');
  });
});
