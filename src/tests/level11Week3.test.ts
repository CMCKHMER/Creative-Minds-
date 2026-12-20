import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const data = (html: string, name: string) => JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Week 3 Level 11a and 11c tests', () => {
  for (const [slug, count] of [['11a-w3-paraphrase', 15], ['11c-w3-listening', 12]] as const) {
    it(`integrates ${slug} with protected matching question sets`, () => {
      // Every planner drill is teacher-assignment-only: the public practice
      // route is gone and the twin carries the answer-free questions.
      expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const student = data(assigned, 'CMC_PRIVATE_TEST');
      expect(student.questions).toHaveLength(count);
      const groupIds = new Set(student.groups.map((g: { id: string }) => g.id));
      for (const question of student.questions as { gid: string }[]) {
        expect(groupIds.has(question.gid)).toBe(true);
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

  it('uses the supplied recording for 11c and does not invent audio for 11a', () => {
    const assigned = readFileSync(`${root}/tests/private/11c-w3-listening.html`, 'utf8');
    const student = data(assigned, 'CMC_PRIVATE_TEST');
    expect(student.meta.audio).toBe('../isec2-week5.mp3');
    expect(student.meta.instructions).toContain('one best answer');
    expect(assigned).toContain("(c.audio?'<div");
    expect(createHash('md5').update(readFileSync(`${root}/tests/isec2-week5.mp3`)).digest('hex')).toBe('fb92f185c4511e3071e491076c7f5b41');
    expect(data(readFileSync(`${root}/tests/private/11a-w3-paraphrase.html`, 'utf8'), 'CMC_PRIVATE_TEST').meta.audio).toBe('');
  });
});
