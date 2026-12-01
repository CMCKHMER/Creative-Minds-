import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const component = readFileSync('src/components/ToeflJuniorAssessments.tsx', 'utf8');
const theme = readFileSync('src/holographic-theme.css', 'utf8');

describe('TOEFL Junior assessment spatial theme', () => {
  it('uses open floating assessment modules rather than the former dark hero and photo tabs', () => {
    expect(component).toContain('cmc-assessment-holo-header');
    expect(component).toContain('cmc-assessment-module');
    expect(component).toContain('cmc-assessment-tab');
    expect(component).not.toContain('data-keep-dark');
    expect(component).not.toContain('blur-[140px]');
    expect(component).not.toContain('card-skill-speaking.jpg');
  });

  it('gives each assessment text group a readable holographic card surface', () => {
    expect(theme).toContain('#toefl-junior-assessments .cmc-assessment-module {');
    expect(theme).toContain('font-weight: 800 !important;');
    expect(theme).toContain('text-shadow: 0 0 15px rgba(73,233,255,.13);');
    expect(theme).toContain('html.light #toefl-junior-assessments .cmc-assessment-module');
    expect(theme).toMatch(/#toefl-junior-assessments \.cmc-assessment-module \{[^}]*background: var\(--cmc-card-face\)/);
    expect(theme).toMatch(/#toefl-junior-assessments \.cmc-assessment-module:hover \{[^}]*background: var\(--cmc-card-raised\)/);
  });
});
