import { existsSync, readFileSync } from 'node:fs';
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
      // Every planner drill is teacher-assignment-only: the public practice
      // route is gone and the twin carries the answer-free questions.
      expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const student = readData(assigned, 'CMC_PRIVATE_TEST');

      expect(student.groups).toHaveLength(groups);
      expect(student.groups.filter((g: { passage?: string }) => !!g.passage)).toHaveLength(passages);
      expect(student.questions).toHaveLength(20);
      const groupIds = new Set(student.groups.map((g: { id: string }) => g.id));
      for (const question of student.questions as { gid: string }[]) {
        expect(groupIds.has(question.gid)).toBe(true);
      }

      expect(assigned).not.toContain('window.TEST_BANKS=');
      expect(assigned).not.toContain('window.CMC_SEAL=');
      expect(assigned).not.toContain('student-invite.js');

      const hubEntry = readFileSync(`${root}/index.html`, 'utf8').split('\n').find((line) => line.includes(`file:'${slug}.html'`));
      expect(hubEntry).toContain('private:true');
      const panelEntry = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}.html'`));
      expect(panelEntry).toContain('private: true');
      const studioEntry = readFileSync('public/studio/index.html', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}'`));
      expect(studioEntry).toContain('private: true');
    });
  }
});
