// Status lights for student-result rows (used by the unified Student
// results hub in BiWeeklyTestsPanel / PrivateAssignmentPanel).
//
// States:
//   none    — no submissions yet (grey)
//   pending — finished (submitted) but not graded yet (amber)
//   passed  — graded at or above the pass threshold (green)
//   failed  — graded below the pass threshold (red)
//
// Pure helpers live here so the mapping is unit-tested independently of
// either panel; ResultDot is the shared dot rendering.

export type ResultLightState = 'none' | 'pending' | 'passed' | 'failed';

/** Score at/above which a graded attempt counts as passed. Matches the
 *  long-standing 50% colour split in the attempt feed. */
export const RESULT_PASS_THRESHOLD = 50;

/** Light for one submission: ungraded → pending, else pass/fail by score. */
export function submissionLight(
  score: { scorePct: number } | null | undefined,
): ResultLightState {
  if (!score) return 'pending';
  return score.scorePct >= RESULT_PASS_THRESHOLD ? 'passed' : 'failed';
}

/** Aggregate light for one assignment/test across its submissions.
 *  Pending (any ungraded submission) takes precedence, then any failure,
 *  otherwise passed; no submissions at all is 'none'. */
export function assignmentLight(
  submissionIds: readonly string[],
  scoreById: Record<string, { scorePct: number } | undefined>,
): ResultLightState {
  if (submissionIds.length === 0) return 'none';
  if (submissionIds.some((id) => !scoreById[id])) return 'pending';
  return submissionIds.some((id) => (scoreById[id]?.scorePct ?? 0) < RESULT_PASS_THRESHOLD)
    ? 'failed'
    : 'passed';
}

export const RESULT_LIGHT_META: Record<ResultLightState, { label: string; dotClass: string }> = {
  none: { label: 'No submissions yet', dotClass: 'bg-slate-500' },
  pending: { label: 'Finished — not graded yet', dotClass: 'bg-amber-400' },
  passed: { label: 'Graded — passed', dotClass: 'bg-emerald-400' },
  failed: { label: 'Graded — failed', dotClass: 'bg-rose-500' },
};

/** Small colour-coded status dot with an explanatory tooltip/label. */
export function ResultDot({ state }: { state: ResultLightState }) {
  const meta = RESULT_LIGHT_META[state];
  return (
    <span
      role="img"
      aria-label={meta.label}
      title={meta.label}
      className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/25 ${meta.dotClass}`}
    />
  );
}
