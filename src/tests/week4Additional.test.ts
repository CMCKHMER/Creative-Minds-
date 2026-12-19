import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const readData = (html: string, name: string) =>
  JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

const cases = [
  { slug: 'isec1-w4-reading', groups: 2, passages: 0 },
  { slug: '11c-w4-reading-complex', groups: 5, passages: 5 },
] as const;

describe('additional Week 4 PDF drills', () => {
  for (const { slug, groups, passages } of cases) {
    it(`integrates ${slug} with protected matching question sets`, () => {
      const practice = readFileSync(`${root}/tests/${slug}.html`, 'utf8');
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const config = readData(practice, 'TEST_CONFIG');
      const banks = readData(practice, 'TEST_BANKS');
      const student = readData(assigned, 'CMC_PRIVATE_TEST');

      expect(config.groups).toHaveLength(groups);
      expect(config.groups.filter((g: { passage?: string }) => !!g.passage)).toHaveLength(passages);
      expect(student.groups.filter((g: { passage?: string }) => !!g.passage)).toHaveLength(passages);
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

      expect(readFileSync(`${root}/index.html`, 'utf8')).toContain(`file:'${slug}.html'`);
      expect(readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8')).toContain(`slug: '${slug}.html'`);
      expect(readFileSync('public/studio/index.html', 'utf8')).toContain(`slug: '${slug}'`);
    });
  }
});
