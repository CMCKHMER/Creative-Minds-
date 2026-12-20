import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const twinPath = `${root}/tests/private/9a-w2-orientation.html`;
const readData = (html: string, name: string) => JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Level 9a Week 2 orientation drill', () => {
  it('has all four PDF sections and the same answer-free questions in the private page', () => {
    expect(existsSync(`${root}/tests/9a-w2-orientation.html`)).toBe(false);
    const privatePage = readFileSync(twinPath, 'utf8');
    const student = readData(privatePage, 'CMC_PRIVATE_TEST');
    expect(student.groups.map((group: { id: string }) => student.questions.filter((q: { gid: string }) => q.gid === group.id).length)).toEqual([6, 5, 5, 7]);
    expect(student.questions).toHaveLength(23);
    for (const question of student.questions as { gid: string }[]) {
      expect(question).not.toHaveProperty('answer');
    }
    expect(privatePage).not.toContain('window.TEST_BANKS=');
    expect(student.meta.transcript).toBe('');
  });

  it('uses the recording linked by the PDF in the private page', () => {
    const privatePage = readFileSync(twinPath, 'utf8');
    const student = readData(privatePage, 'CMC_PRIVATE_TEST');
    expect(student.meta.audio).toBe('../diagnostic-listening.mp3');
    expect(privatePage).toContain("(c.audio?'<div");
    const audio = readFileSync(`${root}/tests/diagnostic-listening.mp3`);
    expect(createHash('md5').update(audio).digest('hex')).toBe('dbbf95799fb337a281dd147aef7925ca');
  });

  it('is listed as private in the planner, dashboard and Studio without duplicating the former listing', () => {
    const planner = readFileSync(`${root}/index.html`, 'utf8');
    const panel = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8');
    const studio = readFileSync('public/studio/index.html', 'utf8');
    const hubEntry = planner.split('\n').find((line) => line.includes("file:'9a-w2-orientation.html'"));
    expect(hubEntry).toContain('private:true');
    const panelEntry = panel.split('\n').find((line) => line.includes("slug: '9a-w2-orientation.html'"));
    expect(panelEntry).toContain('private: true');
    expect(panel).toMatch(/slug: 'diagnostic\.html', group: RETIRED_GROUP, retired: true/);
    const studioEntry = studio.split('\n').find((line) => line.includes("slug: '9a-w2-orientation'"));
    expect(studioEntry).toContain('private: true');
  });
});
