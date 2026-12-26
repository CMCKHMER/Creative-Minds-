import { describe, expect, it } from 'vitest';
import { assignmentLight, RESULT_PASS_THRESHOLD, submissionLight } from '../lib/resultLights';

/**
 * Pins the status-light mapping used across the Student results hub:
 * grey = nothing submitted, amber = finished but ungraded,
 * green = graded/passed, red = graded/failed.
 */

describe('submissionLight', () => {
  it('ungraded submissions are pending', () => {
    expect(submissionLight(null)).toBe('pending');
    expect(submissionLight(undefined)).toBe('pending');
  });

  it('graded submissions split at the pass threshold', () => {
    expect(submissionLight({ scorePct: 100 })).toBe('passed');
    expect(submissionLight({ scorePct: RESULT_PASS_THRESHOLD })).toBe('passed');
    expect(submissionLight({ scorePct: RESULT_PASS_THRESHOLD - 1 })).toBe('failed');
    expect(submissionLight({ scorePct: 0 })).toBe('failed');
  });
});

describe('assignmentLight', () => {
  it('no submissions is none', () => {
    expect(assignmentLight([], {})).toBe('none');
  });

  it('any ungraded submission makes the assignment pending', () => {
    expect(assignmentLight(['a'], {})).toBe('pending');
    expect(assignmentLight(['a', 'b'], { a: { scorePct: 90 } })).toBe('pending');
    // Pending takes precedence even when another submission already failed.
    expect(assignmentLight(['a', 'b'], { a: { scorePct: 10 } })).toBe('pending');
  });

  it('all graded: any failure is failed, otherwise passed', () => {
    expect(assignmentLight(['a', 'b'], { a: { scorePct: 80 }, b: { scorePct: 50 } })).toBe('passed');
    expect(assignmentLight(['a', 'b'], { a: { scorePct: 80 }, b: { scorePct: 49 } })).toBe('failed');
  });
});
