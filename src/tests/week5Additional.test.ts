import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { gradeSubmission } from '../lib/biweeklyGrading';
import {
  containsAnswerFields,
  PRIVATE_ASSIGNMENT_SLUGS,
  validatePrivateTestKey,
  validatePrivateTestPair,
  validatePrivateTestPayload,
} from '../lib/privateTestDelivery';

const root = 'public/biweek-planner';
const cases = [
  {
    slug: 'week5-phrasal-verbs',
    groups: ['l10-w5-phrasal', 'l10-w5-reported'],
    title: 'Phrasal Verbs and Reported Speech',
  },
  {
    slug: '11a-w5-reduced-clauses',
    groups: ['l11a-w5-reduced', 'l11a-w5-gerunds'],
    title: 'Reduced Clauses and Gerunds',
  },
  {
    slug: '11c-w5-adjective-clauses',
    groups: ['l11c-w5-adjective', 'l11c-w5-tags'],
    title: 'Adjective Clauses with Object Relative Pronouns and Tag Questions',
  },
] as const;

function shellData(html: string, name: 'CMC_PRIVATE_SHELL' | 'CMC_PRIVATE_MANIFEST') {
  const match = html.match(new RegExp(`window\\.${name}=(.*?);\\s*\\n`));
  if (!match) throw new Error(`Missing ${name}`);
  return JSON.parse(match[1]) as {
    testId?: string;
    slug?: string;
    questionCount?: number;
    title?: string;
    kicker?: string;
    total?: number;
    parts?: { title: string; total: number }[];
  };
}

describe('additional Week 5 PDF drills: private-by-default catalog contract', () => {
  it('keeps exactly the three new private slugs and preserves the older grammar drills as private twins', () => {
    expect([...PRIVATE_ASSIGNMENT_SLUGS]).toEqual(cases.map((entry) => entry.slug));
    for (const slug of ['week5-grammar', '11c-w5-grammar']) {
      expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      expect(assigned).toContain('window.CMC_PRIVATE_TEST=');
      expect(assigned).not.toContain('window.TEST_BANKS=');
      expect(assigned).not.toContain('student-invite.js');
    }
    expect(new Set(cases.map((entry) => entry.title)).size).toBe(3);
  });

  for (const { slug, title } of cases) {
    it(`has no public page or answer seal for ${slug}`, () => {
      expect(existsSync(`${root}/tests/${slug}.html`)).toBe(false);
      const assigned = readFileSync(`${root}/tests/private/${slug}.html`, 'utf8');
      const shell = shellData(assigned, 'CMC_PRIVATE_SHELL');
      const manifest = shellData(assigned, 'CMC_PRIVATE_MANIFEST');
      expect(shell).toMatchObject({ testId: `biweek-${slug}`, slug, questionCount: 20 });
      expect(manifest).toMatchObject({ title, total: 20 });
      expect(manifest.parts?.map((part) => part.total)).toEqual([10, 10]);
      expect(assigned).toContain('<script src="../../private-test.js"></script>');
      expect(assigned).toContain('data-private-assignment="true"');
      for (const forbidden of ['window.CMC_PRIVATE_TEST=', 'window.TEST_BANKS=', 'window.TEST_CONFIG=', 'window.CMC_SEAL=', 'student-invite.js']) {
        expect(assigned, forbidden).not.toContain(forbidden);
      }

      const counts = JSON.parse(readFileSync(`${root}/test-counts.json`, 'utf8')).tests;
      expect(counts[slug].total).toBe(20);
      const seals = JSON.parse(readFileSync(`${root}/answer-seals.json`, 'utf8')).seals;
      expect(seals).not.toHaveProperty(slug);

      const hub = readFileSync(`${root}/index.html`, 'utf8');
      const hubEntry = hub.split('\n').find((line) => line.includes(`file:'${slug}.html'`));
      expect(hubEntry).toContain('private:true');
      const panel = readFileSync('src/components/BiWeeklyTestsPanel.tsx', 'utf8');
      const panelEntry = panel.split('\n').find((line) => line.includes(`slug: '${slug}.html'`));
      expect(panelEntry).toContain('private: true');
      const studio = readFileSync('public/studio/index.html', 'utf8');
      expect(studio).toContain(`slug: '${slug}'`);
      expect(studio).toContain('function isPrivateStudioTest');
      expect(studio).toContain('function publishDoc');
      expect(studio).toContain('Private drills must be assigned');
    });
  }
});

// The real PDF-derived files deliberately live outside Git. When a teacher or
// maintainer supplies them through CMC_PRIVATE_KEYS_DIR (or the sibling
// private-test-keys directory), this check exercises the complete offline
// payload/key/grading contract without copying answers into the repository.
const externalRoot = process.env.CMC_PRIVATE_KEYS_DIR
  ? resolve(process.env.CMC_PRIVATE_KEYS_DIR)
  : resolve(process.cwd(), '../private-test-keys');
const externalReady = cases.every(({ slug }) =>
  existsSync(resolve(externalRoot, `biweek-${slug}.questions.json`))
  && existsSync(resolve(externalRoot, `biweek-${slug}.key.json`)));

describe('external Week 5 PDF payload and mocked grading verification', () => {
  it.skipIf(!externalReady)('renders 20 answer-free questions and grades perfect and one-wrong attempts for every drill', () => {
    for (const { slug, groups } of cases) {
      const payload = validatePrivateTestPayload(
        JSON.parse(readFileSync(resolve(externalRoot, `biweek-${slug}.questions.json`), 'utf8')),
        slug,
      );
      const key = validatePrivateTestKey(
        JSON.parse(readFileSync(resolve(externalRoot, `biweek-${slug}.key.json`), 'utf8')),
        slug,
        payload.questions.length,
      );
      validatePrivateTestPair(payload, key);
      expect(payload.questions).toHaveLength(20);
      expect(payload.groups.map((group) => group.id)).toEqual([...groups]);
      expect(containsAnswerFields(payload)).toBe(false);
      expect(key.questions).toHaveLength(20);

      const perfectAnswers = Object.fromEntries(key.questions.map((question) => [
        `q${question.qnum}`,
        Array.isArray(question.answer) ? question.answer.join('|') : String(question.answer),
      ]));
      const perfect = gradeSubmission(key, perfectAnswers);
      expect(perfect).toMatchObject({ correctCount: 20, totalCount: 20, scorePct: 100, missed: [], blank: [] });

      const oneWrongAnswers = { ...perfectAnswers };
      const first = key.questions[0];
      const original = String(first.answer);
      oneWrongAnswers[`q${first.qnum}`] = original === '0' ? '1' : '0';
      const oneWrong = gradeSubmission(key, oneWrongAnswers);
      expect(oneWrong).toMatchObject({ correctCount: 19, totalCount: 20, scorePct: 95, missed: [first.qnum], blank: [] });
    }
  });
});
