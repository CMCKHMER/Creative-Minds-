import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const slug = '11a-w4-reading';
const readData = (html: string, name: string) =>
  JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Week 4 Level 11a reading test', () => {
  it('integrates the sealed public page with its answer-free private twin', () => {
    const practice = readFileSync(`${root}/tests/${slug}.html`, 'utf8');
    const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
    const config = readData(practice, 'TEST_CONFIG');
    const banks = readData(practice, 'TEST_BANKS');
    const student = readData(assigned, 'CMC_PRIVATE_TEST');

    expect(config.groups).toHaveLength(4);
    expect(config.groups.map((g: { id: string }) => g.id)).toEqual([
      'l11a-w4-infographic',
      'l11a-w4-arguments',
      'l11a-w4-idioms',
      'l11a-w4-rhetorical',
    ]);
    expect(config.groups.every((g: { passage?: string }) => !!g.passage)).toBe(true);
    const rows = config.groups.flatMap((g: { id: string }) => banks[g.id]);
    expect(rows).toHaveLength(20);
    expect(student.questions).toHaveLength(20);
    rows.forEach((row: [string, string[], number], index: number) => {
      expect(row[2]).toBe(-1);
      expect(student.questions[index]).toMatchObject({ prompt: row[0], choices: row[1] });
      expect(student.questions[index]).not.toHaveProperty('answer');
    });

    expect(practice).toContain('window.CMC_SEAL=');
    expect(practice).toContain('../answer-seal.js');
    expect(assigned).not.toContain('window.TEST_BANKS=');
    expect(assigned).not.toContain('window.CMC_SEAL=');
    expect(assigned).not.toContain('student-invite.js');
  });

  it('is listed in Week 4, the teacher dashboard, and Studio', () => {
    expect(readFileSync(`${root}/index.html`, 'utf8')).toContain(`file:'${slug}.html'`);
    expect(readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8')).toContain(`slug: '${slug}.html'`);
    expect(readFileSync('public/studio/index.html', 'utf8')).toContain(`slug: '${slug}'`);
  });
});
