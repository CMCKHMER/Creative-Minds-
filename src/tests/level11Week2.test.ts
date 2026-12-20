import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const readData = (html: string, name: string) =>
  JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

const cases = [
  { slug: '11a-w2-complex-sentences', group: 'l11a-w2-complex-sentences' },
  { slug: '11c-w2-grammar-practice', group: 'l11c-w2-grammar-practice' },
] as const;

describe('Week 2 Level 11a and 11c PDF drills', () => {
  for (const { slug, group } of cases) {
    it(`integrates ${slug} with protected matching question sets`, () => {
      // Every planner drill is teacher-assignment-only: the public practice
      // route is gone and the twin carries the answer-free questions.
      expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const student = readData(assigned, 'CMC_PRIVATE_TEST');

      expect(student.groups).toHaveLength(1);
      expect(student.groups[0].id).toBe(group);
      expect(student.questions).toHaveLength(20);
      for (const question of student.questions as { gid: string }[]) {
        expect(question.gid).toBe(group);
        expect(question).not.toHaveProperty('answer');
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
