import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from './kidGradeResources';

const kidGradeHubSource = readFileSync('src/components/KidGradeHub.tsx', 'utf8');

describe('Kid Program grade resource pathway', () => {
  it('highlights the syllabus on the Kid 11 card with a dark burgundy surface', () => {
    const kid11 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 11);
    expect(kid11?.materials[0]).toMatchObject({ id: 'kid-11-rfc3-syllabus', kind: 'Course syllabus' });
    expect(kidGradeHubSource).toContain('data-kid-syllabus-card={isSyllabus ?');
    expect(kidGradeHubSource).toContain('bg-[#2b101d] hover:border-rose-200/55 hover:bg-[#351323]');
  });

  it('highlights the syllabus on the Kid 12 card with a light-blue surface', () => {
    const kid12 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 12);
    expect(kid12?.materials[0]).toMatchObject({
      id: 'kid-12-rfc3-syllabus',
      kind: 'Course syllabus',
      title: 'Reading Future Create 3B · Course Syllabus',
      href: './rfc3/kid12-syllabus.html',
    });
    // The syllabus sits first on the card, ahead of the Unit 9 homework.
    expect(kid12?.materials[1]?.id).toBe('kid-12-homework-u9-hw1');
    expect(kidGradeHubSource).toContain("const isKid12Syllabus = isSyllabus && resource.grade === 12;");
    expect(kidGradeHubSource).toContain('border-sky-300/70 bg-sky-100 hover:border-sky-200 hover:bg-sky-50');
    // The supplied PDF actually ships on the site.
    expect(existsSync('public/rfc3/kid12-reading-future-create-3b-syllabus.pdf')).toBe(true);
  });

  it('has one clearly identified space for every grade from 5 through 12', () => {
    expect(KID_GRADE_RESOURCES.map((grade) => grade.grade)).toEqual([5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('links Kid 6 RFC2, Kid 7 RFC1, Kid 8 Change 3, and Kid 11 RFC3 resources', () => {
    const kid6 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 6);
    const kid7 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 7);
    const kid8 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 8);
    const kid11 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 11);
    expect(kid6?.status).toBe('available');
    // Kid 6 worksheets are served from this site's public/rfc2/ directory.
    expect(kid6?.materials.map((material) => material.href)).toEqual([
      './rfc2/rfc2unitwords.html',
      './rfc2/rfc2un.html',
      './rfc2/rfc2dic.html',
      './rfc2/rfc2unittest.html',
      './rfc2/unit9-smart-glasses-hw.html',
    ]);
    expect(kid7?.status).toBe('available');
    // Kid 7 worksheets are served from this site's public/rfc1/ directory,
    // following the same self-contained + back-to-CMC pattern as Kid 6.
    expect(kid7?.materials.map((material) => material.href)).toEqual([
      './rfc1/word-list.html',
      './rfc1/unscramble.html',
      './rfc1/dictation.html',
      './rfc1/unit-test.html',
    ]);
    expect(kid8?.status).toBe('available');
    expect(kid8?.materials.map((material) => material.href)).toEqual([
      './rfc-change3/word-list.html',
      './rfc-change3/dictation.html',
      './rfc-change3/unscramble.html',
      './rfc-change3/review-tests.html',
    ]);
    expect(kid8?.materials.every((material) => material.units === 16)).toBe(true);
    expect(kid8?.materials.map((material) => material.kind)).toEqual([
      'Vocabulary list', 'Dictation worksheet', 'Unscramble sheet', 'Review test',
    ]);
    const kid10 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 10);
    expect(kid10?.status).toBe('available');
    // Kid 10 worksheets are served from this site's public/rfc-create2/
    // directory, following the same pattern as Kid 9 (rfc-create1).
    expect(kid10?.materials.map((material) => material.href)).toEqual([
      './rfc-create2/kid10-reading-future-create-2-syllabus.pdf',
      './rfc-create2/word-list.html',
      './rfc-create2/dictation.html',
      './rfc-create2/unscramble.html',
      './rfc-create2/unit-test.html',
      './rfc-create2/review-tests.html',
    ]);
    expect(kid10?.materials.map((material) => material.kind)).toEqual([
      'Course syllabus', 'Vocabulary list', 'Dictation worksheet', 'Unscramble sheet', 'Review test', 'Review test',
    ]);
    expect(kid10?.materials.slice(1, 5).every((material) => material.units === 16)).toBe(true);
    expect(kid10?.materials[5]?.units).toBe(4);
    expect(existsSync('public/rfc-create2/kid10-reading-future-create-2-syllabus.pdf')).toBe(true);
    for (const page of ['word-list.html', 'dictation.html', 'unscramble.html', 'unit-test.html', 'review-tests.html']) {
      expect(existsSync(`public/rfc-create2/${page}`)).toBe(true);
    }
    expect(kid11?.status).toBe('available');
    // Kid 11 worksheets are served from this site's public/rfc3/ directory
    // (absolute URLs so the links also work from the static HTML worksheets),
    // plus the shareable online-homework worksheets (relative URLs, deep
    // links into the Unit 2, Unit 13, Unit 14 and Unit 15 files) whose pages
    // carry the student \"Submit to Teacher\" completion button.
    expect(kid11?.materials.map((material) => material.href)).toEqual([
      './rfc3/kid11-reading-future-create-3a-syllabus.pdf',
      'https://cmckhmer.github.io/Creative-Minds-/rfc3/word-list.html',
      'https://cmckhmer.github.io/Creative-Minds-/rfc3/dictation.html',
      'https://cmckhmer.github.io/Creative-Minds-/rfc3/review-tests.html',
      'https://cmckhmer.github.io/Creative-Minds-/rfc3/unscramble.html',
      './rfc3/doctor-fish.html#hw-a',
      './rfc3/doctor-fish.html#hw-b',
      './rfc3/doctor-fish.html#hw-c',
      './rfc3/unit13hw.html#hw-a',
      './rfc3/unit13hw.html#hw-b',
      './rfc3/unit13hw.html#hw-c',
      './rfc3/unit15hw.html#hw-a',
      './rfc3/unit15hw.html#hw-b',
      './rfc3/unit15hw.html#hw-c',
      './rfc3/unit2hw.html#hw-a',
      './rfc3/unit2hw.html#hw-b',
      './rfc3/unit2hw.html#hw-c',
      './rfc3/unit3hw.html#hw-a',
      './rfc3/unit3hw.html#hw-b',
      './rfc3/unit3hw.html#hw-c',
      './rfc3/unit4hw.html#hw-a',
      './rfc3/unit4hw.html#hw-b',
      './rfc3/unit4hw.html#hw-c',
      './rfc3/unit16hw.html#hw-a',
      './rfc3/unit16hw.html#hw-b',
      './rfc3/unit16hw.html#hw-c',
      './rfc3/unit12-13-quiz.html',
      './rfc3/unit15-quiz.html',
      './rfc3/unit16-quiz.html',
    ]);
    // The online-homework entries are the teacher's Unit 14 (Doctor Fish),
    // Unit 13, Unit 15, Unit 2 (Leonardo da Vinci), Unit 3 (Pocahontas) and
    // Unit 4 (Walt Disney) three-homework files (one row per homework) — the
    // only materials allowed outside the grade's Reading Future book naming.
    const kid11Homework = kid11?.materials.filter((material) => material.kind === 'Online homework') ?? [];
    expect(kid11Homework.map((material) => material.id)).toEqual([
      'kid-11-homework-u14-hw1',
      'kid-11-homework-u14-hw2',
      'kid-11-homework-u14-hw3',
      'kid-11-homework-u13-hw1',
      'kid-11-homework-u13-hw2',
      'kid-11-homework-u13-hw3',
      'kid-11-homework-u15-hw1',
      'kid-11-homework-u15-hw2',
      'kid-11-homework-u15-hw3',
      'kid-11-homework-u2-hw1',
      'kid-11-homework-u2-hw2',
      'kid-11-homework-u2-hw3',
      'kid-11-homework-u3-hw1',
      'kid-11-homework-u3-hw2',
      'kid-11-homework-u3-hw3',
      'kid-11-homework-u4-hw1',
      'kid-11-homework-u4-hw2',
      'kid-11-homework-u4-hw3',
      'kid-11-homework-u16-hw1',
      'kid-11-homework-u16-hw2',
      'kid-11-homework-u16-hw3',
    ]);
    expect(kid11Homework.slice(0, 3).map((material) => material.title)).toEqual([
      'Unit 14 · Homework 1 — Spa Intake File',
      'Unit 14 · Homework 2 — Treatment Analyst',
      'Unit 14 · Homework 3 — Health Writer',
    ]);
    expect(kid11Homework.slice(0, 3).every((material) => material.description.includes('Doctor Fish'))).toBe(true);
    // Each homework is gated by its own share doc; ALL of them stay
    // completely invisible to students until the teacher shares them, so
    // the teacher can assign ONE homework at a time.
    expect(kid11Homework.map((material) => material.shareDoc)).toEqual([
      'hw-kid11-u14-hw1',
      'hw-kid11-u14-hw2',
      'hw-kid11-u14-hw3',
      'hw-kid11-u13-hw1',
      'hw-kid11-u13-hw2',
      'hw-kid11-u13-hw3',
      'hw-kid11-u15-hw1',
      'hw-kid11-u15-hw2',
      'hw-kid11-u15-hw3',
      'hw-kid11-u2-hw1',
      'hw-kid11-u2-hw2',
      'hw-kid11-u2-hw3',
      'hw-kid11-u3-hw1',
      'hw-kid11-u3-hw2',
      'hw-kid11-u3-hw3',
      'hw-kid11-u4-hw1',
      'hw-kid11-u4-hw2',
      'hw-kid11-u4-hw3',
      'hw-kid11-u16-hw1',
      'hw-kid11-u16-hw2',
      'hw-kid11-u16-hw3',
    ]);
    expect(kid11Homework.map((material) => material.hideUntilShared)).toEqual(new Array(21).fill(true));
    // The secure quiz is also share-gated (teacher-only until shared) and
    // relates to Kid 11 Review Quiz (Review Tests 1–4).
    const kid11Secure = kid11?.materials.find((m) => m.id === 'kid-11-secure-quiz-u12-13');
    expect(kid11Secure).toBeDefined();
    expect(kid11Secure?.shareDoc).toBe('hw-kid11-u12-13-quiz');
    expect(kid11Secure?.hideUntilShared).toBe(true);
    expect(kid11Secure?.kind).toBe('Review test');
    expect(kid11Secure?.href).toBe('./rfc3/unit12-13-quiz.html');
    expect(kid11Secure?.description).toContain('Review Tests 1–4');
    expect(kid11Secure?.description.toLowerCase()).toContain('teacher-only');
    expect(kid11Secure?.description.toLowerCase()).toContain('violation report');
    expect(kid11Secure?.description.toLowerCase()).toContain('leaderboard');
    // The Unit 15 secure live quiz (DNA Bank, Version A) uses the same share
    // gate pattern: teacher shares hw-kid11-u15-quiz and only then students
    // see it.
    const kid11SecureU15 = kid11?.materials.find((m) => m.id === 'kid-11-secure-quiz-u15');
    expect(kid11SecureU15).toBeDefined();
    expect(kid11SecureU15?.shareDoc).toBe('hw-kid11-u15-quiz');
    expect(kid11SecureU15?.hideUntilShared).toBe(true);
    expect(kid11SecureU15?.kind).toBe('Review test');
    expect(kid11SecureU15?.href).toBe('./rfc3/unit15-quiz.html');
    expect(kid11SecureU15?.description).toContain('DNA Bank');
    expect(kid11SecureU15?.description).toContain('Unit 15 Homework 1–3');
    expect(kid11SecureU15?.description.toLowerCase()).toContain('teacher-only');
    expect(kid11SecureU15?.description.toLowerCase()).toContain('violation report');
    expect(kid11SecureU15?.description.toLowerCase()).toContain('leaderboard');
    // The Unit 16 secure live quiz (Domestication) uses the same share gate
    // pattern as the Units 12–13 quiz: teacher shares hw-kid11-u16-quiz and
    // only then students see it.
    const kid11SecureU16 = kid11?.materials.find((m) => m.id === 'kid-11-secure-quiz-u16');
    expect(kid11SecureU16).toBeDefined();
    expect(kid11SecureU16?.shareDoc).toBe('hw-kid11-u16-quiz');
    expect(kid11SecureU16?.hideUntilShared).toBe(true);
    expect(kid11SecureU16?.kind).toBe('Review test');
    expect(kid11SecureU16?.href).toBe('./rfc3/unit16-quiz.html');
    expect(kid11SecureU16?.description).toContain('Domestication');
    expect(kid11SecureU16?.description).toContain('Unit 16 Homework 1–3');
    expect(kid11SecureU16?.description.toLowerCase()).toContain('teacher-only');
    expect(kid11SecureU16?.description.toLowerCase()).toContain('violation report');
    expect(kid11SecureU16?.description.toLowerCase()).toContain('leaderboard');
    expect(KID_GRADE_RESOURCES.filter((grade) => ![6, 7, 8, 9, 10, 11, 12].includes(grade.grade)).every((grade) => grade.status === 'planned' && grade.materials.length === 0)).toBe(true);
  });

  it('gives every multi-unit kid worksheet a direct per-unit link (?unit= / ?test=)', () => {
    // Teachers share these links for assigned work: ?unit=N (or ?test=N on
    // review pages) must open that worksheet directly, not the selector.
    // Kid 8 (rfc-change3) already supports this in its own JS files; the
    // other grades carry the shared CMC deep-link snippet.
    const deepLinkPages = [
      'public/rfc1/dictation.html', 'public/rfc1/unit-test.html', 'public/rfc1/unscramble.html', 'public/rfc1/word-list.html',
      'public/rfc2/rfc2dic.html', 'public/rfc2/rfc2un.html', 'public/rfc2/rfc2unittest.html', 'public/rfc2/rfc2unitwords.html',
      'public/rfc-create1/dictation.html', 'public/rfc-create1/review-tests.html', 'public/rfc-create1/unscramble.html', 'public/rfc-create1/unit-test.html', 'public/rfc-create1/word-list.html',
      'public/rfc-create2/dictation.html', 'public/rfc-create2/review-tests.html', 'public/rfc-create2/unscramble.html', 'public/rfc-create2/unit-test.html', 'public/rfc-create2/word-list.html',
      'public/rfc3/dictation.html', 'public/rfc3/review-tests.html', 'public/rfc3/unscramble.html', 'public/rfc3/word-list.html',
    ];
    for (const page of deepLinkPages) {
      expect(readFileSync(page, 'utf8'), page).toContain('CMC unit deep link');
    }
    // Kid 8's shared engines read the same params on load.
    expect(readFileSync('public/rfc-change3/live-worksheet.js', 'utf8')).toContain(".get('unit')");
    expect(readFileSync('public/rfc-change3/word-list.js', 'utf8')).toContain(".get('unit')");
    expect(readFileSync('public/rfc-change3/review-tests.js', 'utf8')).toContain(".get('test')");
  });

  it('keeps the Unit 9 Kid 6 and Kid 12 assignments independently share-gated', () => {
    const kid6 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 6);
    const kid12 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 12);
    const smart = kid6?.materials.find((material) => material.id === 'kid-6-homework-u9-hw1');
    const related = kid12?.materials.find((material) => material.id === 'kid-12-homework-u9-hw1');
    const practice = kid12?.materials.find((material) => material.id === 'kid-12-homework-u9-hw2');
    expect(kid12?.status).toBe('available');
    expect(kid12?.materials).toHaveLength(27); // syllabus + fourteen Unit 9–12 homework sheets + twelve converted course tests
    expect(smart).toMatchObject({ href: './rfc2/unit9-smart-glasses-hw.html', drillSlug: 'unit9-smart-glasses-hw.html', shareDoc: 'hw-kid6-u9-hw1', hideUntilShared: true });
    expect(related).toMatchObject({ href: './rfc3/unit9-related-homework.html', drillSlug: 'unit9-related-homework.html', shareDoc: 'hw-kid12-u9-hw1', hideUntilShared: true });
    expect(practice).toMatchObject({ href: './rfc3/unit9-reading-vocab-practice.html', drillSlug: 'unit9-reading-vocab-practice.html', shareDoc: 'hw-kid12-u9-hw2', hideUntilShared: true });
    expect(new Set([smart?.shareDoc, related?.shareDoc, practice?.shareDoc]).size).toBe(3);
  });

  it('adds the four KID12 assignments in the requested order with independent gates and printable PDFs', () => {
    const kid12 = KID_GRADE_RESOURCES.find((grade) => grade.grade === 12);
    const added = kid12?.materials.filter((material) => [
      'kid-12-homework-u9-hw3',
      'kid-12-homework-u10-hw1',
      'kid-12-homework-u10-hw2',
      'kid-12-homework-u11-hw1',
    ].includes(material.id)) ?? [];
    expect(added.map((material) => material.id)).toEqual([
      'kid-12-homework-u9-hw3',
      'kid-12-homework-u10-hw1',
      'kid-12-homework-u10-hw2',
      'kid-12-homework-u11-hw1',
    ]);
    expect(added.map((material) => material.href)).toEqual([
      './rfc3/unit-9-vocab-assignment.html',
      './rfc3/unit-10-reading-vocab-practice.html',
      './rfc3/unit-10-vocab-assignment.html',
      './rfc3/unit-11-reading-vocab-practice.html',
    ]);
    expect(added.map((material) => material.shareDoc)).toEqual([
      'hw-kid12-u9-hw3',
      'hw-kid12-u10-hw1',
      'hw-kid12-u10-hw2',
      'hw-kid12-u11-hw1',
    ]);
    for (const material of added) {
      expect(material).toMatchObject({
        kind: 'Online homework',
        drillSlug: material.href.split('/').pop(),
        hideUntilShared: true,
        printPdf: material.href.replace(/\.html$/, '.pdf'),
      });
      expect(material.description).toContain('Only visible once shared');
    }
    expect(new Set(added.map((material) => material.shareDoc)).size).toBe(4);
    expect(new Set(added.map((material) => material.drillSlug)).size).toBe(4);
    expect(added[2].description).toContain('Q12 is clearly reconstructed');
  });

  it('uses the published Reading Future book name per available grade', async () => {
    // The hub resolves book names through GRADE_BOOK_NAMES — keep the data
    // titles and the map in sync so no available card falls back to generic copy.
    const { GRADE_BOOK_NAMES } = await import('../components/KidGradeHub');
    for (const grade of KID_GRADE_RESOURCES) {
      if (grade.status === 'available' && grade.materials.length > 0) {
        expect(GRADE_BOOK_NAMES[grade.grade], `grade ${grade.grade} missing book name`).toBeDefined();
        for (const material of grade.materials) {
          if (material.kind === 'Online homework') continue; // standalone homework, not a book worksheet
          expect(material.title).toContain(GRADE_BOOK_NAMES[grade.grade]);
        }
      }
    }
  });
});
