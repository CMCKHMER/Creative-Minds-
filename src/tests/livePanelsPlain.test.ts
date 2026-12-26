import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dashboard = readFileSync('src/components/FirebaseDashboard.tsx', 'utf8');
const biweekly = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8');

/**
 * Owner decision: the Live Class Results panels (and the Bi-Weekly panel)
 * are plain — no circuit-board HUD skin. The circuit texture comes from
 * the .cmcdc-panel/.cmcdc-stat rules in command-center.css, so these
 * components must not carry those classes, the MDL tech-strip codes, or
 * the decorative HUD chrome elements.
 */
describe('live panels are plain (no circuit HUD skin)', () => {
  it('FirebaseDashboard carries no cmcdc panel/stat/stage skin or MDL codes', () => {
    for (const token of [
      'cmcdc-panel',
      'cmcdc-stat',
      'cmcdc-stage',
      'cmcdc-hudfloor',
      'cmcdc-hudframe',
      'cmcdc-consolebar',
      'MDL-R01',
      'MDL-F02',
      'MDL-H03',
      'MDL-P01',
    ]) {
      expect(dashboard, token).not.toContain(token);
    }
  });

  it('panel titles survive as plain headings', () => {
    expect(dashboard).toContain('Class Performance Planets');
    expect(dashboard).toContain('Attempt Feed · Live');
    expect(dashboard).toContain('Your Drill History');
    expect(dashboard).toContain('Live from the drill floor — recent submissions');
  });

  it('Bi-Weekly panel is detached from the HUD skin', () => {
    expect(biweekly).not.toContain('data-hud-panel="bw-tests"');
    expect(biweekly).not.toContain('hudp-strip');
  });
});
