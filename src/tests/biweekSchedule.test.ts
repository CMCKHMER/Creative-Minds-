import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { PLANNER_DRILLS, PLANNER_WEEKS, plannerWeekLabel } from '../lib/plannerCatalog';
import { ALL_PRIVATE_PAGE_SLUGS } from '../lib/privateTestDelivery';

const html = readFileSync('public/biweek-planner/index.html', 'utf8');
const data = html.match(/const WEEKS=\[[\s\S]*?\n\];/);
if (!data) throw new Error('Planner week data not found');
const weeks = runInNewContext(`${data[0]} WEEKS`) as { n: number; title: string; tests: { file: string; text?: string; private?: boolean; directHtml?: boolean }[] }[];
const files = (n: number) => weeks.find(week => week.n === n)!.tests.map(test => test.file);

describe('bi-weekly schedule', () => {
  it('keeps the requested tests, removing only the selected weekly listings', () => {
    expect(files(2)).toEqual(['9b-w2-grammar.html', '9a-w2-orientation.html', 'structure.html', '11a-w2-complex-sentences.html', '11c-w2-grammar.html', '11c-w2-grammar-practice.html', 'week2-grammar.html', 'isec2-w2-listening.html']);
    expect(files(3)).toEqual(['9b-w3-listening.html', '9a-w3-listening.html', '11a-w3-paraphrase.html', '11c-w3-listening.html', 'week3-listening.html', 'isec2-w3-grammar.html', 'isec1-w3-grammar.html']);
    expect(files(4)).toEqual(['isec2-w4-inference.html', 'isec1-w4-reading.html', '11a-w4-reading.html', '11c-w4-reading-complex.html', '9b-w4-reading.html', '9a-w4-grammar.html', 'week4-reading.html']);
    expect(files(5)).toEqual(['isec2-w5-grammar.html', '11c-w5-grammar.html', '9b-w5-grammar.html', '9a-w5-reading.html', 'isec2-w5-listening.html', 'week5-grammar.html', 'week5-phrasal-verbs.html', '11a-w5-reduced-clauses.html', '11c-w5-adjective-clauses.html']);
    expect(files(6)).toEqual(['isec2-w6-tone.html', '9b-w6-listening.html', '9a-w6-listening.html', 'isec2-w6-grammar.html', 'isec1-w6-politeness.html']);
    expect(files(7)).toEqual(['9b-w7-reading.html', '9a-w7-grammar.html', 'isec2-w7-reading.html', 'isec2-w7-bionics.html', 'isec1-w7-interpreting-materials.html', 'level10-w7-summarizing-synthesis.html', '11a-w7-synthesizing-paragraphs.html', '11c-w7-vocabulary-precision.html']);
    expect(files(8)).toEqual(['9b-w8-grammar.html', '9a-w8-reading.html', 'week8-mock.html']);
  });
  it('keeps every listed destination and every test question count available', () => {
    const counts = JSON.parse(readFileSync('public/biweek-planner/test-counts.json', 'utf8')).tests;
    for (const week of weeks) for (const { file, private: isPrivate, directHtml } of week.tests) {
      const page = `public/biweek-planner/tests/${file}`;
      const twin = `public/biweek-planner/tests/private/${file}`;
      expect(existsSync(page), file).toBe(!isPrivate);
      if (isPrivate) expect(existsSync(twin), file).toBe(true);
      if (directHtml) {
        // Direct HTML is a verified-teacher preview, not a public invite
        // drill and not a private twin. Both safeguards must remain explicit.
        expect(existsSync(twin), file).toBe(false);
        expect(existsSync(page.replace(/\.html$/, '.pdf')), file).toBe(false);
        const source = readFileSync(page, 'utf8');
        expect(source, file).toContain('<script src="../teacher-gate.js"></script>');
        expect(source, file).toContain('<script src="../answer-seal.js?v=1"></script>');
        expect(source, file).not.toContain('student-invite.js');
      }
      if (file.endsWith('.html')) expect(counts[file.replace(/\.html$/, '')], file).toBeTruthy();
    }
  });
  it('mirrors the planner’s private-assignment drills in the dashboard dropdown catalog', () => {
    // The dashboard dropdowns render plannerCatalog — it must carry the same
    // weeks, private-assignment drills in the same order and the same labels
    // as the planner page. directHtml teacher previews are intentionally excluded.
    const plannerHtmlDrills = weeks.flatMap((week) =>
      week.tests.filter((test) => test.file.endsWith('.html') && !test.directHtml).map((test) => ({
        slug: test.file.replace(/\.html$/, ''),
        label: test.text ?? '',
      })),
    );
    expect(PLANNER_WEEKS.map((week) => week.week)).toEqual(weeks.map((week) => week.n));
    expect(PLANNER_WEEKS.map((week) => week.title)).toEqual(weeks.map((week) => week.title));
    expect(PLANNER_DRILLS).toEqual(plannerHtmlDrills);
    // Group headings read like the planner cards (week number + heading).
    for (const week of PLANNER_WEEKS) expect(plannerWeekLabel(week)).toMatch(new RegExp(`^Week ${week.week}\\b`));
    // Every private-assignment planner drill stays deliverable with a count;
    // directHtml teacher previews are intentionally excluded from this picker.
    const counts = JSON.parse(readFileSync('public/biweek-planner/test-counts.json', 'utf8')).tests;
    for (const drill of PLANNER_DRILLS) {
      expect(ALL_PRIVATE_PAGE_SLUGS, drill.slug).toContain(drill.slug);
      expect(existsSync(`public/biweek-planner/tests/private/${drill.slug}.html`), drill.slug).toBe(true);
      expect(counts[drill.slug]?.total, drill.slug).toBeGreaterThan(0);
    }
  });
  it('renders the planner catalog in both dashboard dropdowns', () => {
    const assignmentPanel = readFileSync('src/components/PrivateAssignmentPanel.tsx', 'utf8');
    const testsPanel = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8');
    for (const [name, source] of [['PrivateAssignmentPanel', assignmentPanel], ['BiWeeklyTestsPanel', testsPanel]] as const) {
      expect(source, name).toContain('PLANNER_WEEKS.map((week)');
      expect(source, name).toContain('plannerWeekLabel(week)');
    }
    // The assignment picker no longer offers the off-planner slug list.
    expect(assignmentPanel).not.toContain('CATALOG.map((entry)');
    expect(testsPanel).not.toContain('CATALOG_GROUPS.map(');
  });
});
