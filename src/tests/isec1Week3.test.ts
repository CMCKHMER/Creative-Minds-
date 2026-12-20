import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const slug = 'isec1-w3-grammar';
const group = 'isec1-w3-grammar-list';
const readData = (html: string, name: string) =>
  JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Week 3 ISEC I grammar test', () => {
  it('delivers an answer-free private twin with no public route', () => {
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
  });

  it('is listed as private in Week 3, the teacher dashboard, and Studio', () => {
    const hubEntry = readFileSync(`${root}/index.html`, 'utf8').split('\n').find((line) => line.includes(`file:'${slug}.html'`));
    expect(hubEntry).toContain('private:true');
    const panelEntry = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}.html'`));
    expect(panelEntry).toContain('private: true');
    const studioEntry = readFileSync('public/studio/index.html', 'utf8').split('\n').find((line) => line.includes(`slug: '${slug}'`));
    expect(studioEntry).toContain('private: true');
  });
});
