import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const practice = readFileSync(`${root}/tests/9a-w2-orientation.html`, 'utf8');
const privatePage = readFileSync(`${root}/tests/private/9a-w2-orientation.html`, 'utf8');
const readData = (html: string, name: string) => JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);
const config = readData(practice, 'TEST_CONFIG');
const banks = readData(practice, 'TEST_BANKS');
const student = readData(privatePage, 'CMC_PRIVATE_TEST');

describe('Level 9a Week 2 orientation drill', () => {
  it('has all four PDF sections and the same answer-free questions in the student page', () => {
    expect(config.groups.map((group: { id: string }) => banks[group.id].length)).toEqual([6, 5, 5, 7]);
    const rows = config.groups.flatMap((group: { id: string }) => banks[group.id]);
    expect(student.questions).toHaveLength(23);
    rows.forEach((row: [string, string[], number], index: number) => {
      expect(row[2]).toBe(-1);
      expect(student.questions[index].prompt).toBe(row[0]);
      expect(student.questions[index].choices).toEqual(row[1]);
      expect(student.questions[index]).not.toHaveProperty('answer');
    });
    expect(practice).toContain('window.CMC_SEAL=');
    expect(privatePage).not.toContain('window.TEST_BANKS=');
    expect(config.transcript).toBe('');
  });

  it('uses the recording linked by the PDF, in both page variants', () => {
    expect(config.audio).toBe('diagnostic-listening.mp3');
    expect(student.meta.audio).toBe('../diagnostic-listening.mp3');
    expect(privatePage).toContain("(c.audio?'<div");
    const audio = readFileSync(`${root}/tests/${config.audio}`);
    expect(createHash('md5').update(audio).digest('hex')).toBe('dbbf95799fb337a281dd147aef7925ca');
  });

  it('is available from the planner, dashboard and Studio without duplicating the former listing', () => {
    const planner = readFileSync(`${root}/index.html`, 'utf8');
    const panel = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8');
    const studio = readFileSync('public/studio/index.html', 'utf8');
    expect(planner).toContain("file:'9a-w2-orientation.html'");
    expect(panel).toContain("slug: '9a-w2-orientation.html'");
    expect(panel).toMatch(/slug: 'diagnostic\.html', group: RETIRED_GROUP, retired: true/);
    expect(studio).toContain("slug: '9a-w2-orientation'");
  });
});
