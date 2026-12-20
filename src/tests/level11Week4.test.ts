import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const slug = '11a-w4-reading';
const readData = (html: string, name: string) =>
  JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Week 4 Level 11a reading test', () => {
  it('delivers an answer-free private twin with no public route', () => {
    expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
    const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
    const student = readData(assigned, 'CMC_PRIVATE_TEST');

    expect(student.groups).toHaveLength(4);
    expect(student.groups.map((g: { id: string }) => g.id)).toEqual([
      'l11a-w4-infographic',
      'l11a-w4-arguments',
      'l11a-w4-idioms',
      'l11a-w4-rhetorical',
    ]);
    expect(student.groups.every((g: { passage?: string }) => !!g.passage)).toBe(true);
    expect(student.questions).toHaveLength(20);
    const groupIds = new Set(student.groups.map((g: { id: string }) => g.id));
    for (const question of student.questions as { gid: string }[]) {
      expect(groupIds.has(question.gid)).toBe(true);
      expect(question).not.toHaveProperty('answer');
    }

    expect(assigned).not.toContain('window.TEST_BANKS=');
    expect(assigned).not.toContain('window.CMC_SEAL=');
    expect(assigned).not.toContain('student-invite.js');
  });

  it('is listed as private in Week 4, the teacher dashboard, and Studio', () => {
    const hubEntry = readFileSync(`${root}/index.html`, 'utf8').split('\n').find((line) => line.includes(`file:'${slug}.html'`));
    expect(hubEntry).toContain('private:true');
    const panelEntry = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}.html'`));
    expect(panelEntry).toContain('private: true');
    const studioEntry = readFileSync('public/studio/index.html', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}'`));
    expect(studioEntry).toContain('private: true');
  });
});
