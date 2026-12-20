// The question count of a bi-weekly test must be the same everywhere:
// what the teacher is told when sharing it, what the student answers, and
// what the result is scored out of. Regression for the owner's report —
// "the Diagnostic showed N questions, the live sheet said 9 and 4 correct":
// the 9 was the test's size before it was replaced on 9 Nov 2026.

import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AnswerKeyMap } from '../lib/answerSeal';
import { inviteRows } from '../lib/inviteScores';
import { countLine, currentTotal, isEarlierVersion, versionNote } from '../lib/testCounts';
import type { TestCounts } from '../lib/testCounts';

const ROOT = resolve(__dirname, '../..');
const PLANNER = resolve(ROOT, 'public/biweek-planner');
const counts = (JSON.parse(readFileSync(resolve(PLANNER, 'test-counts.json'), 'utf8')) as { tests: TestCounts }).tests;

describe('repository: one question count per test, everywhere', () => {
  it('test-counts.json matches the pages, their private twins and every catalog', () => {
    const out = execFileSync('node', [resolve(ROOT, 'scripts/test_counts.mjs'), '--check'], { encoding: 'utf8' });
    expect(out).toMatch(/test counts OK/);
  });

  it('lists every test page, and the parts add up to the total', () => {
    const pages = readdirSync(resolve(PLANNER, 'tests'))
      .filter((f) => f.endsWith('.html') && !f.startsWith('_'))
      .map((f) => f.replace(/\.html$/, ''))
      .sort();
    const privateOnly = readdirSync(resolve(PLANNER, 'tests/private'))
      .filter((f) => f.endsWith('.html'))
      .map((f) => f.replace(/\.html$/, ''))
      .filter((slug) => !pages.includes(slug));
    expect(Object.keys(counts).sort()).toEqual([...pages, ...privateOnly].sort());
    for (const [slug, t] of Object.entries(counts)) {
      expect(t.total, slug).toBeGreaterThan(0);
      expect(t.parts.reduce((n, p) => n + p.total, 0), slug).toBe(t.total);
    }
  });

  it('a part title that names a number of questions names the real one', () => {
    for (const [slug, t] of Object.entries(counts)) {
      for (const p of t.parts) {
        const said = /\((\d+)\s*questions?\)/i.exec(p.title);
        if (said) expect(Number(said[1]), `${slug}: ${p.title}`).toBe(p.total);
      }
    }
  });

  it('the Week 2 tests the owner compared: Diagnostic 23, Written Expressions 25', () => {
    expect(counts.diagnostic.total).toBe(23);
    expect(counts.diagnostic.parts.map((p) => p.total)).toEqual([6, 5, 5, 7]);
    expect(counts.structure.total).toBe(25);
    expect(countLine(counts.diagnostic)).toBe('23 questions — Part A 6 · Part B 5 · Part C 5 · Part D 7');
  });

  it('the planner routes results to Live Class Results without a duplicate results table', () => {
    const hub = readFileSync(resolve(PLANNER, 'index.html'), 'utf8');
    expect(hub).toContain('data-live-results="true"');
    expect(hub).toContain('#live-results');
    expect(hub).toContain('window.location.href=liveResultsUrl(file)');
    expect(hub).not.toContain("query('invite_attempts'");
    expect(hub).not.toContain('bp-results-wrap');
    expect(hub).toContain('test-counts.json');
    // The answer-seal session is still required to register invite codes.
    expect(hub).toContain('<script src="./answer-seal.js');
    expect(hub).toContain("FS+'/invite_codes?documentId='");
  });
});

describe('the planner does not hand out the same test twice', () => {
  /** The questions a page actually shows, reduced to their words (the same
   *  question can be bracketed or blanked slightly differently on two pages). */
  const words = (prompt: string): string => prompt
    .replace(/<[^>]*>/g, '')
    .replace(/\[[A-D]:\s*/g, '').replace(/\]/g, '')
    .replace(/Which .*$/, '')
    .toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  const questionsOf = (file: string): string[] => {
    const path = resolve(PLANNER, 'tests', file);
    // Private-only assignments intentionally have no public question page.
    if (!existsSync(path)) return [];
    const html = readFileSync(path, 'utf8');
    const cfg = /window\.TEST_CONFIG=(\{.*?\});\n/s.exec(html);
    const banks = /window\.TEST_BANKS=(\{.*?\});\n/s.exec(html);
    if (!cfg || !banks) return [];
    const groups = (JSON.parse(cfg[1]) as { groups?: { id: string }[] }).groups ?? [];
    const data = JSON.parse(banks[1]) as Record<string, unknown[]>;
    return groups.flatMap((g) => (data[g.id] ?? []).map((row) => (Array.isArray(row) && typeof row[0] === 'string' ? words(row[0]) : ''))).filter(Boolean).sort();
  };
  const hub = readFileSync(resolve(PLANNER, 'index.html'), 'utf8');
  const weeks = hub.slice(hub.indexOf('const WEEKS='), hub.indexOf('\n];', hub.indexOf('const WEEKS=')));
  const listed = [...weeks.matchAll(/file:'([^']+\.html)'/g)].map((m) => m[1]);

  // Owner's report (15 Nov 2026): the Week 2 card listed "L9b Grammar:
  // Parallel Structure" and "Level 9b Parallel Structure" — two pages with
  // the same 20 questions.
  it('no two tests on the planner have exactly the same questions', () => {
    expect(listed.length).toBe(46);
    const seen = new Map<string, string>();
    const twice: string[] = [];
    for (const file of new Set(listed)) {
      const q = questionsOf(file);
      if (q.length === 0) continue;
      const sig = q.join('|');
      const other = seen.get(sig);
      if (other) twice.push(`${other} = ${file}`);
      else seen.set(sig, file);
    }
    expect(twice).toEqual([]);
  });

  it('no week card lists the same test page twice', () => {
    const cards = weeks.split(/\{n:(?=\d+,cat:)/).slice(1);
    expect(cards.length).toBeGreaterThanOrEqual(7);
    for (const card of cards) {
      const files = [...card.matchAll(/file:'([^']+\.html)'/g)].map((m) => m[1]);
      expect(files.filter((f, i) => files.indexOf(f) !== i), `week ${parseInt(card, 10)}`).toEqual([]);
    }
  });

  it('retired Week 2 tests are off the planner and Studio list, and kept only under Retired on the dashboard', () => {
    expect(listed).not.toContain('grammar.html');
    expect(listed).not.toContain('business-listening.html');
    expect(listed).not.toContain('isec2-w2-matching.html');
    expect(listed).toContain('9b-w2-grammar.html');
    expect(listed).toContain('isec2-w2-listening.html');
    expect(questionsOf('grammar.html')).toEqual(questionsOf('9b-w2-grammar.html')); // why it was retired
    const studio = readFileSync(resolve(ROOT, 'public/studio/index.html'), 'utf8');
    expect(studio).not.toContain("{ slug: 'grammar',");
    expect(studio).not.toContain("{ slug: 'business-listening',");
    expect(studio).not.toContain("{ slug: 'isec2-w2-matching',");
    // the dashboard keeps them for their earlier results, but offers no new link
    const panel = readFileSync(resolve(ROOT, 'src/components/BiWeeklyTestsPanel.tsx'), 'utf8');
    expect(panel).toMatch(/slug: 'grammar\.html', group: RETIRED_GROUP, retired: true, retiredFor: /);
    expect(panel).toMatch(/slug: 'business-listening\.html', group: RETIRED_GROUP, retired: true, retiredFor: /);
    expect(panel).toMatch(/slug: 'isec2-w2-matching\.html', group: RETIRED_GROUP, retired: true/);
  });

  it('Grammar: Parallel Structure (B2) uses clean underlined segments (no brackets or error-prompt suffix) on both pages', () => {
    const openHtml = readFileSync(resolve(PLANNER, 'tests/9b-w2-grammar.html'), 'utf8');
    const privHtml = readFileSync(resolve(PLANNER, 'tests/private/9b-w2-grammar.html'), 'utf8');
    expect(openHtml).not.toContain('Which marked part contains the error?');
    expect(privHtml).not.toContain('Which marked part contains the error?');
    expect(openHtml).toContain('.err-u{text-decoration:underline');
    expect(privHtml).toContain('.err-u{text-decoration:underline');

    const banksMatch = /window\.TEST_BANKS=(\{.*?\});\n/s.exec(openHtml);
    const privMatch = /window\.CMC_PRIVATE_TEST=(\{.*?\});\n/s.exec(privHtml);
    expect(banksMatch).not.toBeNull();
    expect(privMatch).not.toBeNull();

    const banks = JSON.parse(banksMatch![1]) as Record<string, [string, string[], number][]>;
    const priv = JSON.parse(privMatch![1]) as { questions: { gid: string; qnum: number; prompt: string; choices: string[] }[] };
    expect(banks['l9b-w2-a']).toHaveLength(10);
    for (const [prompt, choices] of banks['l9b-w2-a']) {
      expect(prompt).not.toMatch(/[[\]]/);
      const underlined = [...prompt.matchAll(/<u class="err-u">(.*?)<\/u>/g)].map((m) => m[1]);
      expect(underlined).toEqual(choices);
    }

    const openFlat = [...banks['l9b-w2-a'], ...banks['l9b-w2-b']];
    expect(openFlat).toHaveLength(20);
    expect(priv.questions).toHaveLength(20);
    for (let i = 0; i < 20; i++) {
      expect(openFlat[i][0].endsWith('.')).toBe(true);
      expect(priv.questions[i].prompt).toBe(openFlat[i][0]);
      expect(priv.questions[i].choices).toEqual(openFlat[i][1]);
    }
  });
});

describe('telling an earlier version of a test from the current one', () => {
  it('flags a different total, and nothing else', () => {
    expect(isEarlierVersion(9, 23)).toBe(true);
    expect(isEarlierVersion(23, 23)).toBe(false);
    expect(isEarlierVersion(9, undefined)).toBe(false); // unknown test
    expect(isEarlierVersion(null, 23)).toBe(false);
    expect(isEarlierVersion(0, 23)).toBe(false);
    expect(versionNote(9, 23)).toBe('Earlier version of this test (9 questions; it now has 23)');
    expect(versionNote(1, 23)).toBe('Earlier version of this test (1 question; it now has 23)');
    expect(versionNote(23, 23)).toBe('');
  });

  it('finds a test by slug or by file name', () => {
    expect(currentTotal(counts, 'diagnostic.html')).toBe(23);
    expect(currentTotal(counts, 'diagnostic')).toBe(23);
    expect(currentTotal(counts, 'no-such-test.html')).toBeUndefined();
    expect(currentTotal(null, 'diagnostic')).toBeUndefined();
  });
});

describe('invite-link results on the score sheet', () => {
  const key: AnswerKeyMap = { 'a:0': '1', 'a:1': '0', 'a:2': '2', 'b:0': '0|2' };
  const sheet = (a: Record<string, string>) => JSON.stringify({ v: 1, a });
  const doc = (over: Record<string, unknown>) => ({
    studentName: 'Sok Dara', drillSlug: 'diagnostic.html', drillTitle: 'Orientation Diagnostic',
    submittedAt: '2026-11-14T03:00:00.000Z', scorePct: 0, correctCount: 0, totalCount: 4, ...over,
  });

  it('grades a sealed attempt against the key: total = the key, not what the device sent', () => {
    const { attempts, unscored } = inviteRows(
      [doc({ sealed: true, totalCount: 9, sheet: sheet({ 'a:0': '1', 'a:1': '0', 'a:2': '1', 'b:0': '0|2' }) })],
      () => key,
    );
    expect(unscored).toBe(0);
    expect(attempts).toHaveLength(1);
    expect(attempts[0]).toMatchObject({ correctCount: 3, totalCount: 4, scorePct: 75, viaInvite: true, drillTitle: 'Orientation Diagnostic' });
  });

  it('never shows a made-up score: a sealed attempt without the key is counted, not listed', () => {
    const { attempts, unscored } = inviteRows([doc({ sealed: true, sheet: sheet({ 'a:0': '1' }) })], () => null);
    expect(attempts).toHaveLength(0);
    expect(unscored).toBe(1);
  });

  it('keeps the stored score of an attempt from before the tests were sealed', () => {
    const { attempts } = inviteRows([doc({ scorePct: 44, correctCount: 4, totalCount: 9 })], () => null);
    expect(attempts[0]).toMatchObject({ scorePct: 44, correctCount: 4, totalCount: 9 });
  });
});
