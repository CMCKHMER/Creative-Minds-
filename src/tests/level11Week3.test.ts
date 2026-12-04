import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const root = 'public/biweek-planner';
const data = (html: string, name: string) => JSON.parse(html.match(new RegExp(`window\\.${name}=(.*);\\n`))![1]);

describe('Week 3 Level 11a and 11c tests', () => {
  for (const [slug, count] of [['11a-w3-paraphrase', 15], ['11c-w3-listening', 12]] as const) {
    it(`integrates ${slug} with protected matching question sets`, () => {
      const practice = readFileSync(`${root}/tests/${slug}.html`, 'utf8');
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const config = data(practice, 'TEST_CONFIG');
      const banks = data(practice, 'TEST_BANKS');
      const student = data(assigned, 'CMC_PRIVATE_TEST');
      const rows = config.groups.flatMap((g: { id: string }) => banks[g.id]);
      expect(rows).toHaveLength(count);
      expect(student.questions).toHaveLength(count);
      rows.forEach((row: [string, string[], number], i: number) => {
        expect(row[2]).toBe(-1);
        expect(student.questions[i]).toMatchObject({ prompt: row[0], choices: row[1] });
        expect(student.questions[i]).not.toHaveProperty('answer');
      });
      expect(practice).toContain('window.CMC_SEAL=');
      expect(assigned).not.toContain('student-invite.js');
      expect(readFileSync(`${root}/index.html`, 'utf8')).toContain(`file:'${slug}.html'`);
      expect(readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8')).toContain(`slug: '${slug}.html'`);
      expect(readFileSync('public/studio/index.html', 'utf8')).toContain(`slug: '${slug}'`);
    });
  }

  it('uses the supplied recording for 11c and does not invent audio for 11a', () => {
    const file = readFileSync(`${root}/tests/11c-w3-listening.html`, 'utf8');
    const assigned = readFileSync(`${root}/tests/private/11c-w3-listening.html`, 'utf8');
    const config = data(file, 'TEST_CONFIG');
    expect(config.audio).toBe('isec2-week5.mp3');
    expect(config.instructions).toContain('one best answer');
    expect(data(assigned, 'CMC_PRIVATE_TEST').meta.audio).toBe('../isec2-week5.mp3');
    expect(assigned).toContain("(c.audio?'<div");
    expect(createHash('md5').update(readFileSync(`${root}/tests/${config.audio}`)).digest('hex')).toBe('fb92f185c4511e3071e491076c7f5b41');
    expect(data(readFileSync(`${root}/tests/11a-w3-paraphrase.html`, 'utf8'), 'TEST_CONFIG').audio).toBeUndefined();
  });
});
