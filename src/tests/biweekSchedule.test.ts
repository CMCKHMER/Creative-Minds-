import { existsSync, readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

const html = readFileSync('public/biweek-planner/index.html', 'utf8');
const data = html.match(/const WEEKS=\[[\s\S]*?\n\];/);
if (!data) throw new Error('Planner week data not found');
const weeks = runInNewContext(`${data[0]} WEEKS`) as { n: number; tests: { file: string; private?: boolean }[] }[];
const files = (n: number) => weeks.find(week => week.n === n)!.tests.map(test => test.file);

describe('bi-weekly schedule', () => {
  it('keeps the requested tests, removing only the selected weekly listings', () => {
    expect(files(2)).toEqual(['9b-w2-grammar.html', '9a-w2-orientation.html', 'structure.html', '11a-w2-complex-sentences.html', '11c-w2-grammar.html', '11c-w2-grammar-practice.html', 'week2-grammar.html', 'isec2-w2-listening.html']);
    expect(files(3)).toEqual(['9b-w3-listening.html', '9a-w3-listening.html', '11a-w3-paraphrase.html', '11c-w3-listening.html', 'week3-listening.html', 'isec2-w3-grammar.html', 'isec1-w3-grammar.html']);
    expect(files(4)).toEqual(['isec2-w4-inference.html', 'isec1-w4-reading.html', '11a-w4-reading.html', '11c-w4-reading-complex.html', '9b-w4-reading.html', '9a-w4-grammar.html', 'week4-reading.html']);
    expect(files(5)).toEqual(['isec2-w5-grammar.html', '11c-w5-grammar.html', '9b-w5-grammar.html', '9a-w5-reading.html', 'isec2-w5-listening.html', 'week5-grammar.html', 'week5-phrasal-verbs.html', '11a-w5-reduced-clauses.html', '11c-w5-adjective-clauses.html']);
    expect(files(6)).toEqual(['isec2-w6-tone.html', '9b-w6-listening.html', '9a-w6-listening.html', 'isec2-w6-grammar.html', 'isec1-w6-politeness.pdf']);
    expect(files(7)).toEqual(['9b-w7-reading.html', '9a-w7-grammar.html', 'isec2-w7-reading.html', 'isec2-w7-bionics.html', 'isec1-w7-interpreting-materials.html', 'level10-w7-summarizing-synthesis.html', '11a-w7-synthesizing-paragraphs.html', '11c-w7-vocabulary-precision.html']);
    expect(files(8)).toEqual(['9b-w8-grammar.html', '9a-w8-reading.html', 'week8-mock.html']);
  });
  it('keeps every listed destination and every test question count available', () => {
    const counts = JSON.parse(readFileSync('public/biweek-planner/test-counts.json', 'utf8')).tests;
    for (const week of weeks) for (const { file, private: isPrivate } of week.tests) {
      expect(existsSync(`public/biweek-planner/tests/${file}`), file).toBe(!isPrivate);
      if (isPrivate) expect(existsSync(`public/biweek-planner/tests/private/${file}`), file).toBe(true);
      if (file.endsWith('.html')) expect(counts[file.replace(/\.html$/, '')], file).toBeTruthy();
    }
  });
});
