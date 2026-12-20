// One-off generator: derive src/lib/plannerCatalog.ts from the planner page's
// WEEKS data so the dashboard dropdown mirrors the planner's private-assignment drills.
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const html = readFileSync('public/biweek-planner/index.html', 'utf8');
const data = html.match(/const WEEKS=\[[\s\S]*?\n\];/);
if (!data) throw new Error('Planner week data not found');
const weeks = runInNewContext(`${data[0]} WEEKS`);

const weeksTs = weeks.map((w) => {
  const drills = w.tests.filter((t) => t.file.endsWith('.html') && t.directHtml !== true);
  const rows = drills.map((t) => `    { slug: '${t.file.replace(/\.html$/, '')}', label: '${t.text.replace(/'/g, "\\'")}' },`);
  return `  {\n    week: ${w.n},\n    title: '${w.title.replace(/'/g, "\\'")}',\n    drills: [\n${rows.join('\n')}\n    ],\n  }`;
});

const out = `// Mirror of the bi-weekly planner schedule (public/biweek-planner/index.html,
// WEEKS data) — the single source of truth for which private-assignment
// drills exist and what they are called on the planner page.
//
// The dashboard dropdowns (PrivateAssignmentPanel and the BiWeeklyTestsPanel
// picker) render THIS catalog — grouped by planner week, in planner order,
// with the planner's own labels — so the drop-down box always matches the
// bi-weekly planner. src/tests/biweekSchedule.test.ts re-reads the planner
// page and fails if this file ever drifts from it (slug, order or label).
//
// PDF reference sheets and direct-HTML conversions marked directHtml are not
// private-assignment drills: they stay planner-only links and are intentionally
// absent from this dropdown catalog.

export interface PlannerDrill {
  /** Slug without extension — matches tests/private/<slug>.html and test-counts.json. */
  slug: string;
  /** The drill's label exactly as it appears on the bi-weekly planner card. */
  label: string;
}

export interface PlannerWeek {
  week: number;
  /** The week card heading on the planner (e.g. "Listening · Extended Talks"). */
  title: string;
  drills: PlannerDrill[];
}

export const PLANNER_WEEKS: readonly PlannerWeek[] = [
${weeksTs.join(',\n')},
];

/** Every private-assignment drill on the bi-weekly planner, in planner order. */
export const PLANNER_DRILLS: readonly PlannerDrill[] = PLANNER_WEEKS.flatMap((week) => week.drills);

export const PLANNER_DRILL_SLUGS: readonly string[] = PLANNER_DRILLS.map((drill) => drueLL);

/** Week-card heading with the week number, as the planner shows it. */
export function plannerWeekLabel(week: PlannerWeek): string {
  return /^week\\b/i.test(week.title) ? week.title : \`Week \${week.week} · \${week.title}\`;
}
`;

writeFileSync('src/lib/plannerCatalog.ts', out.replace('drueLL', 'drill.slug'));
console.log('wrote src/lib/plannerCatalog.ts');
