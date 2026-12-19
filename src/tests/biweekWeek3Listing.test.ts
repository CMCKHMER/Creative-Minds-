import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

describe('Bi-weekly planner Week 3', () => {
  it('omits the three retired listings while retaining the other Week 3 activities', () => {
    const html = readFileSync('public/biweek-planner/index.html', 'utf8');
    const data = html.match(/const WEEKS=\[[\s\S]*?\n\];/);
    expect(data).not.toBeNull();
    const weeks = runInNewContext(`${data![0]} WEEKS`) as { n: number; tests: { file: string }[] }[];
    const files = weeks.find(week => week.n === 3)?.tests.map(test => test.file);
    expect(files).toEqual([
      '9b-w3-listening.html', '9a-w3-listening.html',
      '11a-w3-paraphrase.html', '11c-w3-listening.html',
      'week3-listening.html', 'isec2-w3-grammar.html', 'isec1-w3-grammar.html',
    ]);
  });
});
