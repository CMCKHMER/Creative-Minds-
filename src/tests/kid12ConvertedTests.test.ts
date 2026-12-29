import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';

const read = (name: string) => readFileSync(`public/rfc3/${name}`, 'utf8');

const READING: { file: string; questions: number; shareDoc: string; needle: string }[] = [
  { file: 'reading-test-1.html', questions: 18, shareDoc: 'hw-kid12-reading-1', needle: 'whopping' },
  { file: 'reading-test-2.html', questions: 24, shareDoc: 'hw-kid12-reading-2', needle: 'eschew' },
  { file: 'reading-test-3.html', questions: 17, shareDoc: 'hw-kid12-reading-3', needle: 'original ETS TOEFL Junior text it was taken from' },
  { file: 'reading-test-4.html', questions: 23, shareDoc: 'hw-kid12-reading-4', needle: 'two answers are corrected from the supplied Word key' },
];

const SPEAKING: { file: string; shareDoc: string; needle: string }[] = [
  { file: 'speaking-test-1.html', shareDoc: 'hw-kid12-speaking-1', needle: 'double booked the Lake Room' },
  { file: 'speaking-test-2.html', shareDoc: 'hw-kid12-speaking-2', needle: 'low salary that has a lot of vacation time' },
  { file: 'speaking-test-3.html', shareDoc: 'hw-kid12-speaking-3', needle: 'Which is better, the city or the country?' },
  { file: 'speaking-test-4.html', shareDoc: 'hw-kid12-speaking-4', needle: 'Margie and her dad wanted to build a birdhouse' },
];

const WRITING: { file: string; shareDoc: string; needle: string }[] = [
  { file: 'extended-writing-1.html', shareDoc: 'hw-kid12-writing-1', needle: 'count to a million by ones' },
  { file: 'extended-writing-2.html', shareDoc: 'hw-kid12-writing-2', needle: 'withdraw $10 cash' },
  { file: 'extended-writing-3.html', shareDoc: 'hw-kid12-writing-3', needle: 'how many cars must he wash to make at least $26?' },
  { file: 'extended-writing-4.html', shareDoc: 'hw-kid12-writing-4', needle: 'fireworks stand is almost out of fireworks' },
];

describe('Kid 12 Drive tests converted to HTML pages', () => {
  it.each([...READING, ...SPEAKING, ...WRITING])('$file is a share-gated homework page', ({ file, shareDoc, needle }) => {
    const page = read(file);
    expect(page).toContain('window.CMC_HOMEWORK_CONFIG');
    expect(page).toContain(`"slug": "${file}"`);
    expect(page).toContain(`"shareDoc": "${shareDoc}"`);
    expect(page).toContain("CMC_GATE.guard('account'");
    expect(page).toContain('<div id="hwGate"');
    // Keys/rubrics live only in the teacher-hidden section.
    expect(page).toContain('id="teacherKey" hidden');
    expect(page).toContain(needle);
  });

  it.each(READING)('$file grades every supplied question with its key letter', ({ file, questions }) => {
    const page = read(file);
    expect(page.match(/data-answer="/g)).toHaveLength(questions);
    expect(page).toContain(`Teacher master answer key · Kid 12 Reading Test ${file.match(/\d/)?.[0]}`);
  });

  it('restores Reading Test 3’s festival announcement and corrects Reading Test 4’s Q7/Q17 keys', () => {
    const rt3 = read('reading-test-3.html');
    expect(rt3).toContain('Student Volunteers Needed!');
    expect(rt3).toContain('Carverton Middle School');
    expect(rt3).toContain('December 11th');
    expect(rt3).not.toContain('reconstructed here');
    const rt4 = read('reading-test-4.html');
    expect(rt4).toContain('data-answer="b" data-hint="Choose the best answer."><label><b>7.</b>');
    expect(rt4).toContain('data-answer="b" data-hint="Choose the best answer."><label><b>17.</b>');
    expect(rt4).toContain('<td>Q7</td><td>b. Ways of protecting food</td>');
    expect(rt4).toContain('<td>Q17</td><td>b. It has a large number of caves.</td>');
    expect(rt4).not.toContain('kept exactly as supplied');
  });

  it('gives Speaking Tests 1–3 the shared rubric and timers, Test 4 the story script', () => {
    for (const { file } of SPEAKING.slice(0, 3)) {
      const page = read(file);
      expect(page).toContain('Grammar and Vocabulary');
      expect(page).toContain('Interactive Communication');
      expect(page).toContain('id="spPrepBtn"');
      expect(page).toContain('id="spSpeakBtn"');
    }
    const test1 = read('speaking-test-1.html');
    expect(test1).toContain('id="spPlayBtn"');
    const test3 = read('speaking-test-3.html');
    expect(test3.match(/data-write="/g)).toHaveLength(10);
    const test4 = read('speaking-test-4.html');
    expect(test4).toContain('Teacher rubric &amp; story script · Kid 12 Speaking Test 4');
    for (const n of [1, 2, 3, 4]) expect(test4).toContain(`Picture ${n}`);
  });

  it('keeps Extended Writing prompts, problems and vocabulary intact', () => {
    const ew1 = read('extended-writing-1.html');
    expect(ew1).toContain('id="ew1Prompt"');
    expect(ew1).toContain('Set the Stage of Positive Writing Experiences');
    const ew2 = read('extended-writing-2.html');
    expect(ew2).toContain('Money cycle diagram');
    expect(ew2).toContain('explain how you can save money using your bank account');
    const ew3 = read('extended-writing-3.html');
    expect(ew3.match(/data-write="/g)).toHaveLength(6);
    expect(ew3).toContain('Choose two problems to answer');
    const ew4 = read('extended-writing-4.html');
    expect(ew4).toContain('Law of demand');
    expect(ew4).toContain('a certain amount of imported steel');
  });

  it('serves the course syllabus as a public web page linked to the original PDF', () => {
    const page = read('kid12-syllabus.html');
    expect(page).toContain('href="./kid12-reading-future-create-3b-syllabus.pdf"');
    expect(page.match(/aria-labelledby="syl-u\d+"/g)).toHaveLength(8);
    expect(page).toContain('1maEvR-n293wJbLbEMBCJjPFm2jNeya6i');
    expect(page).toContain('Continuous Assessment Components');
    // Public reference page: no homework gate, no share config.
    expect(page).not.toContain('<div id="hwGate"');
    expect(page).not.toContain('CMC_HOMEWORK_CONFIG');
  });

  it('wires all twelve converted tests + web syllabus into the Kid 12 card', () => {
    const kid12 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 12);
    expect(kid12?.materials).toHaveLength(19);
    expect(kid12?.materials[0]?.href).toBe('./rfc3/kid12-syllabus.html');
    const converted = kid12?.materials.filter((m) => /^hw-kid12-(reading|speaking|writing)-\d$/.test(m.shareDoc ?? '')) ?? [];
    expect(converted).toHaveLength(12);
    for (const material of converted) {
      expect(material.kind).toBe('Online homework');
      expect(material.hideUntilShared).toBe(true);
      expect(material.drillSlug).toBe(material.href.replace('./rfc3/', ''));
      expect(existsSync(`public/rfc3/${material.drillSlug}`)).toBe(true);
    }
    // Every Kid 12 href (and teacher print PDF) resolves to a shipped file.
    for (const material of kid12?.materials ?? []) {
      expect(existsSync(`public/${material.href.slice(2)}`)).toBe(true);
      if (material.printPdf) expect(existsSync(`public/${material.printPdf.slice(2)}`)).toBe(true);
    }
    // The supplied syllabus PDF still ships (linked from the web page).
    expect(existsSync('public/rfc3/kid12-reading-future-create-3b-syllabus.pdf')).toBe(true);
  });
});
