import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { findLiveAssignment, findLiveDrillEntry, liveAssignmentFromSearch, liveDrillFromSearch, liveResultsRequestFromSearch, liveResultsUrl, normalizeLiveDrill } from '../lib/liveResults';

describe('live student results deep links', () => {
  it('normalizes planner files, Firestore ids, and full URLs without allowing paths', () => {
    expect(normalizeLiveDrill('week5-grammar.html')).toBe('week5-grammar');
    expect(normalizeLiveDrill('biweek-week5-phrasal-verbs')).toBe('week5-phrasal-verbs');
    expect(normalizeLiveDrill('https://example.test/biweek-planner/tests/private/week5-grammar.html?assignment=abc')).toBe('week5-grammar');
    expect(normalizeLiveDrill('../secret')).toBe('');
    expect(normalizeLiveDrill(null)).toBe('');
  });

  it('reads and builds the drill-specific Live Class Results URL', () => {
    expect(liveDrillFromSearch('?drill=week5-phrasal-verbs')).toBe('week5-phrasal-verbs');
    expect(liveDrillFromSearch('?drill=week5-grammar.html&auth=student')).toBe('week5-grammar');
    expect(liveDrillFromSearch('?drill=../secret')).toBe('');
    expect(liveResultsUrl('week5-grammar.html')).toBe('../?drill=week5-grammar#live-results');
    expect(liveResultsUrl('week5-phrasal-verbs', './')).toBe('./?drill=week5-phrasal-verbs#live-results');
    expect(liveResultsUrl('week5-phrasal-verbs', '../', 'assignment_123')).toBe('../?drill=week5-phrasal-verbs&assignment=assignment_123#live-results');
    expect(liveAssignmentFromSearch('?drill=week5-phrasal-verbs&assignment=assignment_123')).toBe('assignment_123');
    expect(liveAssignmentFromSearch('?assignment=../secret')).toBe('');
  });

  it('keeps malformed links pending instead of treating them as assignment-only', () => {
    expect(liveResultsRequestFromSearch('')).toEqual({ requested: false, drill: '', assignmentId: '' });
    expect(liveResultsRequestFromSearch('?drill=../secret&assignment=assignment_1')).toEqual({
      requested: true,
      drill: '../secret',
      assignmentId: 'assignment_1',
    });
    expect(liveResultsRequestFromSearch('?assignment=assignment_1')).toEqual({
      requested: true,
      drill: '',
      assignmentId: 'assignment_1',
    });
  });

  it('matches extension-free deep links to catalog entries with .html slugs', () => {
    const entries = [{ slug: '9a-w2-orientation.html' }, { slug: 'biweek-week5-phrasal-verbs.html' }];
    expect(findLiveDrillEntry(entries, '9a-w2-orientation')?.slug).toBe('9a-w2-orientation.html');
    expect(findLiveDrillEntry(entries, 'week5-phrasal-verbs')?.slug).toBe('biweek-week5-phrasal-verbs.html');
    expect(findLiveDrillEntry(entries, '../secret')).toBeUndefined();
  });

  it('never selects an assignment from a different drill', () => {
    const assignments = [
      { id: 'assignment_1', testId: 'biweek-week5-phrasal-verbs' },
      { id: 'assignment_2', testId: 'biweek-11a-w5-reduced-clauses' },
    ];
    expect(findLiveAssignment(assignments, 'week5-phrasal-verbs')?.id).toBe('assignment_1');
    expect(findLiveAssignment(assignments, 'week5-phrasal-verbs', 'assignment_2')).toBeUndefined();
    expect(findLiveAssignment(assignments, '', 'assignment_2')?.id).toBe('assignment_2');
    expect(findLiveAssignment(assignments, '../secret', 'assignment_1')).toBeUndefined();
    expect(findLiveAssignment(assignments, 'week5-grammar')).toBeUndefined();
  });

  it('uses the live-results route in the planner without a duplicate results table', () => {
    const html = readFileSync('public/biweek-planner/index.html', 'utf8');
    const helper = html.match(/function liveResultsUrl\(file\)\{[^}]+\}/)?.[0];
    expect(helper).toBeTruthy();
    expect(runInNewContext(`${helper}; liveResultsUrl('week5-grammar.html')`)).toBe('../?drill=week5-grammar#live-results');
    expect(html).toContain('data-live-results="true"');
    // Private drills now share in place: the share chip opens the one-time
    // assignment pane instead of redirecting to the dashboard.
    expect(html).toContain('id="bp-pane-assign"');
    expect(html).not.toContain('bp-tab-results');
    expect(html).not.toContain('bp-results-wrap');
  });
});
