import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { SealPayload } from '../lib/answerSeal';
import { buildTestKeyFromSeal, parsePrivateTestPayload } from '../lib/sealTestKey';

/**
 * The dashboard "Install answer key" flow rebuilds test_keys/{testId} from
 * the sealed practice bundle. These tests pin the two pure halves:
 * extracting the answer-free payload from a generated private page, and
 * aligning sealed answers onto its questions the way
 * scripts/make_private_test.mjs built the original .key.json files.
 */

describe('parsePrivateTestPayload', () => {
  it('parses the payload even when strings contain braces and semicolons', () => {
    const html = '<script>window.CMC_PRIVATE_TEST={"testId":"biweek-x","meta":{"title":"Tricky }; { title"},"groups":[{"id":"g1","title":"G1"}],"questions":[{"gid":"g1","qnum":1},{"gid":"g1","qnum":2,"type":"text"}]};</script>';
    const payload = parsePrivateTestPayload(html);
    expect(payload.testId).toBe('biweek-x');
    expect(payload.questions).toHaveLength(2);
    expect(payload.groups?.[0].id).toBe('g1');
  });

  it('throws when no payload marker exists', () => {
    expect(() => parsePrivateTestPayload('<html><body>plain</body></html>')).toThrow(/no embedded/);
  });

  it('parses a real generated private page', () => {
    const html = readFileSync('public/biweek-planner/tests/private/9b-w2-grammar.html', 'utf8');
    const payload = parsePrivateTestPayload(html);
    expect(payload.testId).toBe('biweek-9b-w2-grammar');
    expect(payload.questions!.length).toBeGreaterThan(0);
    const groupIds = new Set((payload.groups ?? []).map((g) => g.id));
    for (const q of payload.questions!) expect(groupIds.has(q.gid)).toBe(true);
  });
});

describe('buildTestKeyFromSeal', () => {
  const payload = {
    groups: [{ id: 'g1', title: 'One' }, { id: 'g2', title: 'Two' }],
    questions: [
      { gid: 'g1', qnum: 1 },
      { gid: 'g1', qnum: 2, type: 'text' },
      { gid: 'g2', qnum: 3 },
    ],
  };
  const seal: SealPayload = {
    v: 1,
    slug: 'x',
    banks: { g1: [2, 'Hello World'], g2: [[3, 1]] },
  };

  it('aligns answers per bank row, sorts multi-selects, keeps written answers raw', () => {
    const key = buildTestKeyFromSeal({ testId: 'biweek-x', title: 'X', payload, seal });
    expect(key.testId).toBe('biweek-x');
    expect(key.groups).toEqual([{ id: 'g1', title: 'One' }, { id: 'g2', title: 'Two' }]);
    expect(key.questions).toEqual([
      { gid: 'g1', qnum: 1, answer: '2' },
      { gid: 'g1', qnum: 2, answer: 'Hello World', type: 'text' },
      { gid: 'g2', qnum: 3, answer: '1|3' },
    ]);
  });

  it('refuses to install when the seal bank is missing or short', () => {
    const short: SealPayload = { v: 1, slug: 'x', banks: { g1: [2], g2: [[0]] } };
    expect(() => buildTestKeyFromSeal({ testId: 'biweek-x', title: 'X', payload, seal: short }))
      .toThrow(/no answer for Q2/);
    const missing: SealPayload = { v: 1, slug: 'x', banks: { g1: [2, 'a', 'b'] } };
    expect(() => buildTestKeyFromSeal({ testId: 'biweek-x', title: 'X', payload, seal: missing }))
      .toThrow(/no answer for Q3/);
  });
});
