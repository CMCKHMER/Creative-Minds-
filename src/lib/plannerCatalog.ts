// Mirror of the bi-weekly planner schedule (public/biweek-planner/index.html,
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
  {
    week: 2,
    title: 'Orientation & Diagnostic',
    drills: [
    { slug: '9b-w2-grammar', label: 'L9b Grammar: Parallel Structure' },
    { slug: '9a-w2-orientation', label: 'L9a: TOEFL ITP Orientation Diagnostic' },
    { slug: 'structure', label: 'Level 11b Structure' },
    { slug: '11a-w2-complex-sentences', label: 'L11a: Complex Sentences & Noun Usage' },
    { slug: '11c-w2-grammar', label: 'L11c Grammar: Ellipsis & Emphasis Structures' },
    { slug: '11c-w2-grammar-practice', label: 'L11a Grammar Practice: Inversion & Conditionals' },
    { slug: 'week2-grammar', label: 'Level 10 TOEFL Drill' },
    { slug: 'isec2-w2-listening', label: 'ISEC II Biz Listening' },
    ],
  },
  {
    week: 3,
    title: 'Listening · Prediction & Inference',
    drills: [
    { slug: '9b-w3-listening', label: 'L9b: Inference & Attitude' },
    { slug: '9a-w3-listening', label: 'L9a: Short Conversations Quiz' },
    { slug: '11a-w3-paraphrase', label: 'L11a: Identifying Paraphrased Answers' },
    { slug: '11c-w3-listening', label: 'L11c: Long Academic Lectures' },
    { slug: 'week3-listening', label: 'L10: Chance Discoveries' },
    { slug: 'isec2-w3-grammar', label: 'ISEC II C1 Grammar' },
    { slug: 'isec1-w3-grammar', label: 'ISEC I Grammar & Language Use' },
    ],
  },
  {
    week: 4,
    title: 'Structure · Rhetorical Purpose',
    drills: [
    { slug: 'isec2-w4-inference', label: 'L11b Reading: Recognizing Inference' },
    { slug: 'isec1-w4-reading', label: 'ISEC I Workplace Inference & Functional Language' },
    { slug: '11a-w4-reading', label: 'L11a Reading: Infographics, Arguments, Idioms & Rhetorical Purpose' },
    { slug: '11c-w4-reading-complex', label: 'L11c Reading: Complex Infographics & Claims' },
    { slug: '9b-w4-reading', label: 'L9b Reading: Inference Questions' },
    { slug: '9a-w4-grammar', label: 'L9a Grammar: Sentence Completion' },
    { slug: 'week4-reading', label: 'L10 Reading: Genes & Longevity' },
    ],
  },
  {
    week: 5,
    title: 'Reading · Vocabulary in Context',
    drills: [
    { slug: 'isec2-w5-grammar', label: 'L11b Grammar: Mysteries & the Unexplained' },
    { slug: '11c-w5-grammar', label: 'L11c Grammar: Embedded Questions & Conditionals' },
    { slug: '9b-w5-grammar', label: 'L9b Grammar: Modifiers & Connectors' },
    { slug: '9a-w5-reading', label: 'L9a Reading: Main Ideas & Details' },
    { slug: 'isec2-w5-listening', label: 'ISEC II C1 Listening' },
    { slug: 'week5-grammar', label: 'L10 Grammar: Conditionals & Agreement' },
    { slug: 'week5-phrasal-verbs', label: 'L10 Grammar: Phrasal Verbs & Reported Speech' },
    { slug: '11a-w5-reduced-clauses', label: 'L11a Grammar: Reduced Clauses & Gerunds' },
    { slug: '11c-w5-adjective-clauses', label: 'L11c Grammar: Adjective Clauses & Tag Questions' },
    ],
  },
  {
    week: 6,
    title: 'Listening · Extended Talks',
    drills: [
    { slug: 'isec2-w6-tone', label: 'L11b Listening: Tone & Attitude' },
    { slug: '9b-w6-listening', label: 'L9b: Note-Taking Techniques' },
    { slug: '9a-w6-listening', label: 'L9a: Dialogue Analysis' },
    { slug: 'isec2-w6-grammar', label: 'ISEC II C2 Grammar' },
    { slug: 'isec1-w6-politeness', label: 'ISEC I Grammar: Politeness & Modal Clarity' },
    ],
  },
  {
    week: 7,
    title: 'Structure · Error Identification',
    drills: [
    { slug: '9b-w7-reading', label: 'L9b Reading: Reference & Cohesion' },
    { slug: '9a-w7-grammar', label: 'L9a Grammar: Verb Tenses' },
    { slug: 'isec2-w7-reading', label: 'ISEC II C2 Reading: The Algorithmic Enterprise' },
    { slug: 'isec2-w7-bionics', label: 'L11b Reading: Human Bionics' },
    ],
  },
  {
    week: 8,
    title: 'Week 8 · Practice + Full Mock',
    drills: [
    { slug: '9b-w8-grammar', label: 'L9b Grammar: Parallel Structure & Connectors' },
    { slug: '9a-w8-reading', label: 'L9a Reading: Vocabulary in Context' },
    { slug: 'week8-mock', label: 'Level 10 Mock Test' },
    ],
  },
];

/** Every private-assignment drill on the bi-weekly planner, in planner order. */
export const PLANNER_DRILLS: readonly PlannerDrill[] = PLANNER_WEEKS.flatMap((week) => week.drills);

export const PLANNER_DRILL_SLUGS: readonly string[] = PLANNER_DRILLS.map((drill) => drill.slug);

/** Week-card heading with the week number, as the planner shows it. */
export function plannerWeekLabel(week: PlannerWeek): string {
  return /^week\b/i.test(week.title) ? week.title : `Week ${week.week} · ${week.title}`;
}
