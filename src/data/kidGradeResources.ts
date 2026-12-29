export type KidMaterialKind = 'Course syllabus' | 'Vocabulary list' | 'Dictation worksheet' | 'Review test' | 'Unscramble sheet' | 'Sentence unscramble' | 'Online homework';

export interface KidGradeMaterial {
  id: string;
  title: string;
  kind: KidMaterialKind;
  description: string;
  href: string;
  units?: number;
  /** Firestore share doc (biweekly_tests collection) that gates this online
   *  homework — publicly readable, teacher-only write. One doc per homework
   *  so the teacher can assign them one at a time. */
  shareDoc?: string;
  /** Students must not even see the row until the teacher shares this
   *  homework (the card hides it; the page hides its tab and content). */
  hideUntilShared?: boolean;
  /** Optional explicit Firestore drill slug for a standalone assignment.
   *  Kid 11's multi-homework pages use #hw-a/#hw-b/#hw-c instead; a standalone
   *  page has no anchor and must keep every submission under this slug. */
  drillSlug?: string;
  /** Original printable worksheet. Supplied classroom PDFs also contain the
   *  teacher key, so the hub and standalone page expose this link to verified
   *  teachers only; students use the interactive page's Print button. */
  printPdf?: string;
  /** True when the linked printable PDF itself contains the teacher answer
   *  key (the four original Unit 9–11 PDFs). The generated folder PDFs are
   *  key-free and leave this unset, so the hub labels them accordingly. */
  printPdfHasKey?: boolean;
}

export interface KidGradeResource {
  grade: number;
  status: 'available' | 'planned';
  materials: KidGradeMaterial[];
}

function plannedGrade(grade: number): KidGradeResource {
  return { grade, status: 'planned', materials: [] };
}

// Kid 6 — Reading Future Connect 2 worksheets, served from public/rfc2/.
// Each worksheet is a single self-contained HTML file with a back-to-CMC
// floating button. Dictation + Unscramble submit completion scores to the
// `drill_attempts` Firestore collection (project: creative-minds-cambodia)
// using the student's localStorage token, matching the biweek-planner / rfc3
// pattern. The Word List is reference-only (no scoring, no Firestore write).
const kid6Resources: KidGradeMaterial[] = [
  {
    id: 'kid-6-rfc2-word-list',
    title: 'Reading Future Connect 2 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive 16-unit vocabulary reference with parts of speech, definitions, and example sentences.',
    href: './rfc2/rfc2unitwords.html',
    units: 16,
  },
  {
    id: 'kid-6-rfc2-unscramble',
    title: 'Reading Future Connect 2 · Unscramble Sheet',
    kind: 'Sentence unscramble',
    description: 'Rebuild scrambled sentences A–D and place each into the correct gap ①–④ of the passage.',
    href: './rfc2/rfc2un.html',
    units: 16,
  },
  {
    id: 'kid-6-rfc2-dictation',
    title: 'Reading Future Connect 2 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Listen to the unit track and fill all 10 blanks. Spelling-tolerant, multi-word aware, auto-scored.',
    href: './rfc2/rfc2dic.html',
    units: 16,
  },
  {
    id: 'kid-6-rfc2-unit-test',
    title: 'Reading Future Connect 2 · Unit Test',
    kind: 'Review test',
    description: 'Full unit tests: vocabulary fill-ins, sentence matching/unscramble, and reading comprehension. Auto-graded against the publisher answer key. Includes light/dark theme toggle.',
    href: './rfc2/rfc2unittest.html',
    units: 16,
  },
  // Unit 9 Smart Glasses — the supplied sheet is explicitly Kid 6 / Room 213.
  // It is a standalone assignment, so its own page and drill slug keep its
  // submissions separate from the two KID12 Unit 9 sheets.
  {
    id: 'kid-6-homework-u9-hw1',
    title: 'Unit 9 · Smart Glasses for the Blind',
    kind: 'Online homework',
    description: 'Reading Future Connect 2 · Social Studies & Technology: target-word definitions, context fill-ins, reading comprehension, sentence unscrambling and writing — 20 points. Room 213 · Teacher Ry Mam. Only visible once the teacher shares it.',
    href: './rfc2/unit9-smart-glasses-hw.html',
    drillSlug: 'unit9-smart-glasses-hw.html',
    shareDoc: 'hw-kid6-u9-hw1',
    hideUntilShared: true,
  },
];

// Kid 7 — Reading Future Change 1 worksheets, served from public/rfc1/.
// Same pattern as Kid 6: each worksheet is a single self-contained HTML
// file with a back-to-CMC floating button. Dictation locks "Show Key"
// behind the same teacher role-gate script used by rfc2/rfc2dic.html
// (students can take the worksheet and see scores; keys stay teacher-only).
// Worksheets are reference/practice only (no Firestore writes).
const kid7Resources: KidGradeMaterial[] = [
  {
    id: 'kid-7-rfc1-word-list',
    title: 'Reading Future Change 1 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive vocabulary reference for all 16 units — part of speech, definitions, and sample sentences. Review on screen or print.',
    href: './rfc1/word-list.html',
    units: 16,
  },
  {
    id: 'kid-7-rfc1-unscramble',
    title: 'Reading Future Change 1 · Unscramble Sheet',
    kind: 'Unscramble sheet',
    description: 'Rebuild scrambled sentences A–D and place each finished sentence into the correct gap ①–④ of the passage. Auto-graded with instant feedback.',
    href: './rfc1/unscramble.html',
    units: 16,
  },
  {
    id: 'kid-7-rfc1-dictation',
    title: 'Reading Future Change 1 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Play the unit track and fill all 15 blanks. Spelling-tolerant, multi-word aware, auto-scored, with share and print/PDF options. 16 units.',
    href: './rfc1/dictation.html',
    units: 16,
  },
  {
    id: 'kid-7-rfc1-unit-test',
    title: 'Reading Future Change 1 · Unit Test',
    kind: 'Review test',
    description: 'Full unit tests across 16 units: Section A word bank, Section B match/unscramble, Section C reading. Auto-graded with instant scores; print-ready.',
    href: './rfc1/unit-test.html',
    units: 16,
  },
];

// Kid 8 — Reading Future Change 3 materials transcribed from the supplied
// Word List, Dictation, Unscramble, and Review Test PDFs. The interactive
// pages cover the full 16-unit book; matching course audio is not bundled.
const kid8Resources: KidGradeMaterial[] = [
  {
    id: 'kid-8-change3-word-list',
    title: 'Reading Future Change 3 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive vocabulary reference for all 16 units with parts of speech, English definitions, examples, search, and print/PDF.',
    href: './rfc-change3/word-list.html',
    units: 16,
  },
  {
    id: 'kid-8-change3-dictation',
    title: 'Reading Future Change 3 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Interactive 16-unit dictation with 15 blanks per passage, instant checking, a verified-teacher answer key, share links, and print/PDF. Use the matching course audio track.',
    href: './rfc-change3/dictation.html',
    units: 16,
  },
  {
    id: 'kid-8-change3-unscramble',
    title: 'Reading Future Change 3 · Unscramble Sheet',
    kind: 'Unscramble sheet',
    description: 'Rebuild sentences A–D from interactive word chunks, place them in gaps ①–④, and get an instant score. 16 units with share and print/PDF options.',
    href: './rfc-change3/unscramble.html',
    units: 16,
  },
  {
    id: 'kid-8-change3-review-tests',
    title: 'Reading Future Change 3 · Review Tests 1–4',
    kind: 'Review test',
    description: 'Four interactive review tests across Units 1–16: word-bank vocabulary, multiple choice, cloze, sentence unscramble, and written responses. Includes a best-effort auto-check and teacher-gated suggested models (the supplied PDF has no answer key), plus share and print/PDF.',
    href: './rfc-change3/review-tests.html',
    units: 16,
  },
];

// Kid 11 — Reading Future Create 3 worksheets, served from public/rfc3/,
// plus the online-homework worksheets (public/rfc3/doctor-fish.html,
// public/rfc3/unit13hw.html, public/rfc3/unit15hw.html and
// public/rfc3/unit2hw.html). The homework pages follow the same self-contained
// pattern (back-to-CMC button, share menu) and add a "Submit to Teacher"
// completion button that posts the student's name + score to the
// drill_attempts Firestore collection via the validated guest branch (or the
// signed-in localStorage session token) — same pipeline as the rfc2/rfc3
// dictation sheets, no rules change. The rows carry no class id, so they are
// NOT in the dashboard's class feed: the teacher reads them on the score sheet
// behind each homework row's "Scores" button (src/lib/kidHomework.ts). Units 2, 3, 4, 13, 14 and 15 are 3-homework files where EACH
// homework carries its own shareDoc: the teacher assigns one homework at a
// time, and hideUntilShared keeps every unshared homework completely
// invisible to students.
const kid11Resources: KidGradeMaterial[] = [
  {
    id: 'kid-11-rfc3-syllabus',
    title: 'Reading Future Create 3A · Course Syllabus',
    kind: 'Course syllabus',
    description: 'Nine-page course plan with clickable Drive folders for writing, listening, reading, speaking, grammar, readers, and test-taking resources.',
    href: './rfc3/kid11-reading-future-create-3a-syllabus.pdf',
  },
  {
    id: 'kid-11-rfc3-word-list',
    title: 'Reading Future Create 3 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive vocabulary list for all 16 units — definitions, parts of speech, and sample sentences. Select a unit and review on screen or print.',
    href: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/word-list.html',
    units: 16,
  },
  {
    id: 'kid-11-rfc3-dictation',
    title: 'Reading Future Create 3 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Interactive dictation with 20 blanks per unit. Auto-graded, spelling-tolerant, with answer key, share, and print/PDF options. 16 units.',
    href: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/dictation.html',
    units: 16,
  },
  {
    id: 'kid-11-rfc3-review-tests',
    title: 'Reading Future Create 3 · Review Tests 1–4',
    kind: 'Review test',
    description: 'Full interactive review tests covering Units 1–16. Includes vocabulary fill-ins with word banks, multiple choice, cloze gaps, unscramble, and written questions with model answers. 4 tests, auto-graded.',
    href: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/review-tests.html',
    units: 4,
  },
  {
    id: 'kid-11-rfc3-unscramble',
    title: 'Reading Future Create 3 · Unscramble Sheet',
    kind: 'Unscramble sheet',
    description: 'Interactive sentence-unscramble exercises for all 16 units. Rebuild scrambled sentences and place them back into the passage. Auto-graded with instant feedback.',
    href: 'https://cmckhmer.github.io/Creative-Minds-/rfc3/unscramble.html',
    units: 16,
  },
  // Unit 14 — the teacher's 3-homework file (Doctor Fish). Same per-homework
  // share-gate pattern as Units 13/15: one share doc per homework, students
  // see only what the teacher has opened, one homework at a time.
  {
    id: 'kid-11-homework-u14-hw1',
    title: 'Unit 14 · Homework 1 — Spa Intake File',
    kind: 'Online homework',
    description: 'Doctor Fish vocabulary & comprehension: word meanings, intake-note gap fills, reading comprehension, true/false and conjunctive adverbs — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/doctor-fish.html#hw-a',
    shareDoc: 'hw-kid11-u14-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u14-hw2',
    title: 'Unit 14 · Homework 2 — Treatment Analyst',
    kind: 'Online homework',
    description: 'Doctor Fish process & critical thinking: order the visitor journey, link causes to effects, sort benefits vs limitations, verify brochure claims, main idea and a treatment summary — 26 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/doctor-fish.html#hw-b',
    shareDoc: 'hw-kid11-u14-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u14-hw3',
    title: 'Unit 14 · Homework 3 — Health Writer',
    kind: 'Online homework',
    description: 'Doctor Fish writing & speaking: fact vs opinion sort, headline desk, magazine feature, reader-question prep, adverb sentences and a balanced verdict — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/doctor-fish.html#hw-c',
    shareDoc: 'hw-kid11-u14-hw3',
    hideUntilShared: true,
  },
  // Unit 13 — the teacher's 3-homework file (New Homes for Animals). Each
  // homework is gated by its OWN share doc: when the teacher assigns one,
  // only that one appears for students (row + page tab) until it too is
  // shared — hideUntilShared keeps the others completely invisible.
  {
    id: 'kid-11-homework-u13-hw1',
    title: 'Unit 13 · Homework 1 — Field Notebook',
    kind: 'Online homework',
    description: 'New Homes for Animals vocabulary & comprehension: word meanings, gap fills, reading comprehension, true/false and phrasal verbs — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit13hw.html#hw-a',
    shareDoc: 'hw-kid11-u13-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u13-hw2',
    title: 'Unit 13 · Homework 2 — Relocation Mission',
    kind: 'Online homework',
    description: 'New Homes for Animals process & critical thinking: order the mission steps, link causes to effects, sort research vs action, decision desk — 25 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit13hw.html#hw-b',
    shareDoc: 'hw-kid11-u13-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u13-hw3',
    title: 'Unit 13 · Homework 3 — Campaign Studio',
    kind: 'Online homework',
    description: 'New Homes for Animals writing & speaking: fact vs opinion, slogan workshop, campaign text, interview prep and phrasal sentences — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit13hw.html#hw-c',
    shareDoc: 'hw-kid11-u13-hw3',
    hideUntilShared: true,
  },
  // Unit 15 — the teacher's 3-homework file (DNA Bank). Same per-homework
  // share-gate pattern as Unit 13: one share doc per homework, students see
  // only what the teacher has opened, one homework at a time.
  {
    id: 'kid-11-homework-u15-hw1',
    title: 'Unit 15 · Homework 1 — Lab Induction',
    kind: 'Online homework',
    description: 'DNA Bank vocabulary & comprehension: word meanings, lab-note gap fills, reading comprehension, true/false and acronyms — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit15hw.html#hw-a',
    shareDoc: 'hw-kid11-u15-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u15-hw2',
    title: 'Unit 15 · Homework 2 — Chain-Reaction Analyst',
    kind: 'Online homework',
    description: 'DNA Bank cause & effect analysis: order the extinction cascade, link causes to effects, sort causes vs effects, predictions, claim checks and an analysis report — 28 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit15hw.html#hw-b',
    shareDoc: 'hw-kid11-u15-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u15-hw3',
    title: 'Unit 15 · Homework 3 — Conservation Campaigner',
    kind: 'Online homework',
    description: 'DNA Bank writing & speaking: fact vs opinion sort, campaign slogan, campaign text, public Q&A, acronyms in your own words and a closing message — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit15hw.html#hw-c',
    shareDoc: 'hw-kid11-u15-hw3',
    hideUntilShared: true,
  },
  // Unit 2 — the teacher's 3-homework file (Leonardo da Vinci). Same
  // per-homework share-gate pattern as Units 13/14/15: one share doc per
  // homework, students see only what the teacher has opened, one homework
  // at a time.
  {
    id: 'kid-11-homework-u2-hw1',
    title: 'Unit 2 · Homework 1 — Museum Docent',
    kind: 'Online homework',
    description: 'Leonardo da Vinci vocabulary & comprehension: word meanings, tour-note gap fills, reading comprehension, true/false and the suffix -eer — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit2hw.html#hw-a',
    shareDoc: 'hw-kid11-u2-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u2-hw2',
    title: 'Unit 2 · Homework 2 — Timeline Curator',
    kind: 'Online homework',
    description: 'Leonardo da Vinci chronology & critical thinking: order the timeline, link causes to effects, sort main ideas vs supporting details, label checks, detail hunt and an exhibition panel — 27 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit2hw.html#hw-b',
    shareDoc: 'hw-kid11-u2-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u2-hw3',
    title: 'Unit 2 · Homework 3 — Exhibition Critic',
    kind: 'Online homework',
    description: 'Leonardo da Vinci writing & speaking: fact vs opinion sort, exhibition title, magazine review, interview prep, suffix sentences and a balanced verdict — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit2hw.html#hw-c',
    shareDoc: 'hw-kid11-u2-hw3',
    hideUntilShared: true,
  },
  // Unit 3 — the teacher's 3-homework file (Pocahontas). Same per-homework
  // share-gate pattern as Units 2/13/14/15: one share doc per homework,
  // students see only what the teacher has opened, one homework at a time.
  {
    id: 'kid-11-homework-u3-hw1',
    title: 'Unit 3 · Homework 1 — The Archive Record',
    kind: 'Online homework',
    description: 'Pocahontas vocabulary & comprehension: word meanings, catalogue-note gap fills, reading comprehension, true/false and the suffix -ship — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit3hw.html#hw-a',
    shareDoc: 'hw-kid11-u3-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u3-hw2',
    title: 'Unit 3 · Homework 2 — Timeline Historian',
    kind: 'Online homework',
    description: 'Pocahontas chronology & critical thinking: order the timeline, match time expressions to events, link causes to effects, weigh supported vs disputed claims, an evidence check and an archive summary — 27 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit3hw.html#hw-b',
    shareDoc: 'hw-kid11-u3-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u3-hw3',
    title: 'Unit 3 · Homework 3 — Museum Interpreter',
    kind: 'Online homework',
    description: 'Pocahontas writing & speaking: fact vs opinion sort, exhibit title, interpretation text, visitor-question prep, suffix sentences and a balanced verdict — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit3hw.html#hw-c',
    shareDoc: 'hw-kid11-u3-hw3',
    hideUntilShared: true,
  },
  // Unit 4 — the teacher's 3-homework file (Walt Disney). Same per-homework
  // share-gate pattern as the other units: one share doc per homework,
  // students see only what the teacher has opened, one homework at a time.
  {
    id: 'kid-11-homework-u4-hw1',
    title: 'Unit 4 · Homework 1 — The Storyboard Desk',
    kind: 'Online homework',
    description: 'Walt Disney vocabulary & comprehension: word meanings, storyboard-note gap fills, reading comprehension, true/false and the suffix -age — 30 auto-graded points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit4hw.html#hw-a',
    shareDoc: 'hw-kid11-u4-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u4-hw2',
    title: 'Unit 4 · Homework 2 — Timeline Producer',
    kind: 'Online homework',
    description: 'Walt Disney chronology & summarizing: order the timeline, link causes to effects, separate key points from supporting details, fact checks, a summarizing desk and a production summary — 29 auto-graded points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit4hw.html#hw-b',
    shareDoc: 'hw-kid11-u4-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u4-hw3',
    title: 'Unit 4 · Homework 3 — Legacy Writer',
    kind: 'Online homework',
    description: 'Walt Disney writing & speaking: fact vs opinion sort, feature title, magazine feature, interview prep, suffix sentences and a balanced verdict — 16 auto-graded points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit4hw.html#hw-c',
    shareDoc: 'hw-kid11-u4-hw3',
    hideUntilShared: true,
  },
  // Unit 16 uses the same independent teacher share controls and score sheets.
  {
    id: 'kid-11-homework-u16-hw1',
    title: 'Unit 16 · Homework 1 — Farm Field Notes',
    kind: 'Online homework',
    description: 'Domestication: Vocabulary matching, gap fills, reading comprehension, true/false and comparative adjectives — 30 points. Only visible once the teacher shares Homework 1.',
    href: './rfc3/unit16hw.html#hw-a',
    shareDoc: 'hw-kid11-u16-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u16-hw2',
    title: 'Unit 16 · Homework 2 — Domestication Detective',
    kind: 'Online homework',
    description: 'Domestication: Sequence farming steps, match plant and animal uses, sort main ideas, and summarize the passage — 20 points. Only visible once the teacher shares Homework 2.',
    href: './rfc3/unit16hw.html#hw-b',
    shareDoc: 'hw-kid11-u16-hw2',
    hideUntilShared: true,
  },
  {
    id: 'kid-11-homework-u16-hw3',
    title: 'Unit 16 · Homework 3 — Farm Science Writer',
    kind: 'Online homework',
    description: 'Domestication: Distinguish fact from opinion and practice comparatives, science writing and speaking — 11 points. Only visible once the teacher shares Homework 3.',
    href: './rfc3/unit16hw.html#hw-c',
    shareDoc: 'hw-kid11-u16-hw3',
    hideUntilShared: true,
  },
  // Units 12–13 — Secure Live Quiz (teacher-only companion to Review Tests 1–4). Same per-homework share gate as the other Kid 11 homeworks: the teacher shares ONE quiz via hw-kid11-u12-13-quiz and students see it only after it is shared. 40 points, 35-min timer, anti-screenshot / anti-window-switch + violation report & leaderboard.
  {
    id: 'kid-11-secure-quiz-u12-13',
    title: 'Reading Future Create 3 · Units 12–13 Secure Quiz — Version B (Live 35-min)',
    kind: 'Review test',
    description: 'Teacher-only secure live worksheet for Units 12 (Nail Art) & 13 (New Homes for Animals): reading passages, vocabulary, prefix/suffix & verb tense + write-in — 40 pts, 35-min timed, anti-screenshot / anti-switch-window with violation report & class leaderboard. Companion to Review Tests 1–4 (Units 1–16) — share from this card to assign.',
    href: './rfc3/unit12-13-quiz.html',
    shareDoc: 'hw-kid11-u12-13-quiz',
    hideUntilShared: true,
  },
  // Unit 15 — Secure Live Quiz (teacher-only companion to the Unit 15 homework).
  // Same per-homework share gate as the other secure quizzes: the teacher shares
  // ONE quiz via hw-kid11-u15-quiz and students see it only after it is shared.
  {
    id: 'kid-11-secure-quiz-u15',
    title: 'Reading Future Create 3 · Unit 15 Secure Live Quiz — DNA Bank (Version A, Live 30-min)',
    kind: 'Review test',
    description: 'Teacher-only secure live worksheet for Unit 15 (DNA Bank): reading comprehension, prefixes/suffixes, word-bank fill-in, vocabulary matching & write-in — 35 questions, 35 pts, 30-min timed, anti-screenshot / anti-switch-window with violation report & class leaderboard. Companion to Unit 15 Homework 1–3 — share from this card to assign.',
    href: './rfc3/unit15-quiz.html',
    shareDoc: 'hw-kid11-u15-quiz',
    hideUntilShared: true,
  },
  // Unit 16 — Secure Live Quiz (teacher-only companion to the Unit 16 homework).
  // Same per-homework share gate as the Units 12–13 quiz: the teacher shares ONE
  // quiz via hw-kid11-u16-quiz and students see it only after it is shared.
  {
    id: 'kid-11-secure-quiz-u16',
    title: 'Reading Future Create 3 · Unit 16 Secure Live Quiz — Domestication (Live 30-min)',
    kind: 'Review test',
    description: 'Teacher-only secure live worksheet for Unit 16 (Domestication): reading comprehension, vocabulary, true/false & comparatives + write-in — 40 items, 44 pts, 30-min timed, anti-screenshot / anti-switch-window with violation report & class leaderboard. Companion to Unit 16 Homework 1–3 — share from this card to assign.',
    href: './rfc3/unit16-quiz.html',
    shareDoc: 'hw-kid11-u16-quiz',
    hideUntilShared: true,
  },
];

// Kid 9 — Reading Future Create 1 worksheets, transcribed from the teacher's
// "K9_Reading Future Create 1" Drive folder. Same pattern as the other kid
// cards: self-contained HTML worksheets served from public/rfc-create1/ with
// the back-to-CMC button, teacher-gated answer keys, share menu, print/PDF,
// and the drill_attempts score pipeline. The dictation sheet plays the book's
// own Drive audio tracks (Track 03 … Track 33, one per unit) with the device
// voice as a fallback; the syllabus row opens the publisher's PDF from Drive.
const kid9Resources: KidGradeMaterial[] = [
  {
    id: 'kid-9-rfc1-syllabus',
    title: 'Reading Future Create 1 · Course Syllabus',
    kind: 'Course syllabus',
    description: 'Eight-week course plan (2 classes per week) from the publisher PDF: units, book pages, skills, target words and homework for every week. Opens the shared Drive file.',
    href: 'https://drive.google.com/file/d/15SOGHcx9NbPU1Ep3IgKU_UABZO42ZC7n/view',
  },
  {
    id: 'kid-9-rfc1-word-list',
    title: 'Reading Future Create 1 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive vocabulary reference for all 16 units — parts of speech, definitions and sample sentences. Select a unit and review on screen or print.',
    href: './rfc-create1/word-list.html',
    units: 16,
  },
  {
    id: 'kid-9-rfc1-dictation',
    title: 'Reading Future Create 1 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Play the unit audio track and fill all 20 blanks. Spelling-tolerant, multi-word aware, auto-scored, with a teacher key and print/PDF. 16 units.',
    href: './rfc-create1/dictation.html',
    units: 16,
  },
  {
    id: 'kid-9-rfc1-unscramble',
    title: 'Reading Future Create 1 · Unscramble Sheet',
    kind: 'Unscramble sheet',
    description: 'Rebuild scrambled sentences A–D from word chunks and place each one in the correct gap ①–④ of the passage. Auto-graded with instant feedback. 16 units.',
    href: './rfc-create1/unscramble.html',
    units: 16,
  },
  {
    id: 'kid-9-rfc1-unit-test',
    title: 'Reading Future Create 1 · Unit Test',
    kind: 'Review test',
    description: 'Full unit tests across 16 units: Section A word bank (two words not used), Section B match or unscramble, Section C reading comprehension. Auto-graded against the publisher answer key.',
    href: './rfc-create1/unit-test.html',
    units: 16,
  },
  {
    id: 'kid-9-rfc1-review-tests',
    title: 'Reading Future Create 1 · Review Tests 1–4',
    kind: 'Review test',
    description: 'Four interactive review tests across Units 1–16: vocabulary word bank, multiple choice, cloze gaps, sentence unscramble and written responses with model answers. Auto-graded.',
    href: './rfc-create1/review-tests.html',
    units: 4,
  },
];


// Kid 12 — Reading Future Create 3B syllabus (Units 9–16; supplied PDF in
// public/rfc3/ converted to the kid12-syllabus.html web page, with the
// original PDF linked inside it), then the Unit 9 related sheets, the four
// supplied Unit 9–11 KID12 PDFs, and the course tests converted from the
// teacher's Drive files (Reading Tests 1–4 from the Word originals with
// their answer keys, Speaking Tests 1–4 from the Rubric Repair copies,
// Extended Writing 1–4 from the Corrected copies). Each homework is a
// separate standalone assignment with its own share gate and drill slug.
// Teacher master answer keys/rubrics sit in the HTML pages behind the
// verified-teacher preview gate, just like Kid 11.
const kid12Resources: KidGradeMaterial[] = [
  {
    id: 'kid-12-rfc3-syllabus',
    title: 'Reading Future Create 3B · Course Syllabus',
    kind: 'Course syllabus',
    description: 'Eight-page course plan for Units 9–16 with clickable Drive folders for writing, listening, reading, speaking, grammar, and mock-test resources — now as a web page (the original PDF is linked inside it).',
    href: './rfc3/kid12-syllabus.html',
  },
  {
    id: 'kid-12-homework-u9-hw1',
    title: 'Unit 9 Related Homework — Cloze, Morphology & Sentences',
    kind: 'Online homework',
    description: 'Reading Future Create 3 · RFC3 / Listening 6: related-reading cloze, prefixes & suffixes, sentence unscrambling and reflection — 15 questions / 15 points. Includes the teacher master answer key. Only visible once the teacher shares it.',
    href: './rfc3/unit9-related-homework.html',
    drillSlug: 'unit9-related-homework.html',
    shareDoc: 'hw-kid12-u9-hw1',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-homework-u9-hw2',
    title: 'Unit 9 Related Practice — Reading & Vocabulary Usage',
    kind: 'Online homework',
    description: 'Reading Future Create 3 · RFC3 / Listening 6: VR reading, cause & effect, synonyms, prefixes & suffixes and sentence writing — 15 questions / 15 points. Includes the teacher master answer key. Only visible once the teacher shares it.',
    href: './rfc3/unit9-reading-vocab-practice.html',
    drillSlug: 'unit9-reading-vocab-practice.html',
    shareDoc: 'hw-kid12-u9-hw2',
    hideUntilShared: true,
  },
  // The four supplied KID12 / RFC3 / Listening 6 PDFs, in the teacher's
  // requested order. Each has its own share gate and submission slug. Their
  // original PDFs remain available to teachers for printing (page 3 is the
  // supplied master key); Unit 10 Q12 is explicitly reconstructed in HTML.
  {
    id: 'kid-12-homework-u9-hw3',
    title: 'Unit 9 Vocabulary Assignment — Virtual Reality & Art',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 15 key words, word choice, synonyms, prefixes & suffixes, and sentence writing — 15 points. Interactive answers plus teacher key; original printable PDF preserved. Only visible once shared.',
    href: './rfc3/unit-9-vocab-assignment.html',
    drillSlug: 'unit-9-vocab-assignment.html',
    shareDoc: 'hw-kid12-u9-hw3',
    hideUntilShared: true,
    printPdf: './rfc3/unit-9-vocab-assignment.pdf',
    printPdfHasKey: true,
  },
  {
    id: 'kid-12-homework-u9-keywords',
    title: 'Unit 9 Keywords Worksheet — Usage, Synonyms & Antonyms',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 9 key words in context, synonyms, antonyms and sentence writing — 25 questions with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-9-keywords-synonym-antonym.html',
    drillSlug: 'unit-9-keywords-synonym-antonym.html',
    shareDoc: 'hw-kid12-u9-keywords',
    hideUntilShared: true,
    printPdf: './rfc3/unit-9-keywords-synonym-antonym.pdf',
  },
  {
    id: 'kid-12-homework-u9-drill',
    title: 'Unit 9 TOEFL Reading Drill — Virtual Reality & Art',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: TOEFL-style reading drill on virtual-reality art galleries (passage + 8 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-9-related-toefl-drill.html',
    drillSlug: 'unit-9-related-toefl-drill.html',
    shareDoc: 'hw-kid12-u9-drill',
    hideUntilShared: true,
    printPdf: './rfc3/unit-9-related-toefl-drill.pdf',
  },
  {
    id: 'kid-12-homework-u10-hw1',
    title: 'Unit 10 Reading & Vocabulary Practice — From Hidden Alleys to Museum Walls',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: reading comprehension, cause & effect, synonyms, word forms, and sentence writing — 15 points. Interactive answers plus teacher key; original printable PDF preserved. Only visible once shared.',
    href: './rfc3/unit-10-reading-vocab-practice.html',
    drillSlug: 'unit-10-reading-vocab-practice.html',
    shareDoc: 'hw-kid12-u10-hw1',
    hideUntilShared: true,
    printPdf: './rfc3/unit-10-reading-vocab-practice.pdf',
    printPdfHasKey: true,
  },
  {
    id: 'kid-12-homework-u10-hw2',
    title: "Unit 10 Vocabulary Assignment — Banksy's Graffiti Art",
    kind: 'Online homework',
    description: "RFC3 / Listening 6: Banksy's Graffiti Art word choice, synonyms, word forms, and sentence writing — 15 points. Q12 is clearly reconstructed from the teacher key because the student PDF omits it. Original PDF preserved. Only visible once shared.",
    href: './rfc3/unit-10-vocab-assignment.html',
    drillSlug: 'unit-10-vocab-assignment.html',
    shareDoc: 'hw-kid12-u10-hw2',
    hideUntilShared: true,
    printPdf: './rfc3/unit-10-vocab-assignment.pdf',
    printPdfHasKey: true,
  },
  {
    id: 'kid-12-homework-u10-hw1-vocab',
    title: 'Unit 10 Homework 1 — Vocabulary & Morphology',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 10 Homework 1 — vocabulary fill-ins, prefixes/suffixes, matching and sentence writing (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-10-homework-1.html',
    drillSlug: 'unit-10-homework-1.html',
    shareDoc: 'hw-kid12-u10-hw1-vocab',
    hideUntilShared: true,
    printPdf: './rfc3/unit-10-homework-1.pdf',
  },
  {
    id: 'kid-12-homework-u10-hw2-reading',
    title: 'Unit 10 Homework 2 — Reading & Comprehension',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 10 Homework 2 — “Stencils in the Night” reading passage, word choice, unscrambling and short answers (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-10-homework-2.html',
    drillSlug: 'unit-10-homework-2.html',
    shareDoc: 'hw-kid12-u10-hw2-reading',
    hideUntilShared: true,
    printPdf: './rfc3/unit-10-homework-2.pdf',
  },
  {
    id: 'kid-12-homework-u11-hw1',
    title: 'Unit 11 Reading & Vocabulary Practice — The Art of LEGO',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: The Art of LEGO reading, cause & effect, synonyms, word forms, and sentence writing — 15 points. Interactive answers plus teacher key; original printable PDF preserved. Only visible once shared.',
    href: './rfc3/unit-11-reading-vocab-practice.html',
    drillSlug: 'unit-11-reading-vocab-practice.html',
    shareDoc: 'hw-kid12-u11-hw1',
    hideUntilShared: true,
    printPdf: './rfc3/unit-11-reading-vocab-practice.pdf',
    printPdfHasKey: true,
  },
  // Course tests converted from the teacher's Drive files (corrected copies
  // where they exist). Reading Tests 1–4 keep their supplied answer keys in
  // the teacher-gated key section; Speaking rubrics and the Test 4 story
  // script are teacher-only there too. Reading Test 3 Questions 1–4 passage
  // is an image in the Word file, so it is reconstructed from the questions
  // + key and flagged on the page and here.
  {
    id: 'kid-12-homework-u11-hw1-vocab',
    title: 'Unit 11 Homework 1 — Vocabulary & Morphology',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 11 Homework 1 — vocabulary fill-ins, word forms, matching and sentence writing (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-11-homework-1.html',
    drillSlug: 'unit-11-homework-1.html',
    shareDoc: 'hw-kid12-u11-hw1-vocab',
    hideUntilShared: true,
    printPdf: './rfc3/unit-11-homework-1.pdf',
  },
  {
    id: 'kid-12-homework-u11-hw2',
    title: 'Unit 11 Homework 2 — Reading & Comprehension',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 11 Homework 2 — “From Office Desk to Brick Studio” reading passage, word choice, unscrambling and short answers (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-11-homework-2.html',
    drillSlug: 'unit-11-homework-2.html',
    shareDoc: 'hw-kid12-u11-hw2',
    hideUntilShared: true,
    printPdf: './rfc3/unit-11-homework-2.pdf',
  },
  {
    id: 'kid-12-homework-u12-hw1',
    title: 'Unit 12 Homework 1 — Vocabulary & Morphology — Nail Art',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 12 Homework 1 — Nail Art vocabulary fill-ins, suffixes, matching and sentence writing (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-12-homework-1.html',
    drillSlug: 'unit-12-homework-1.html',
    shareDoc: 'hw-kid12-u12-hw1',
    hideUntilShared: true,
    printPdf: './rfc3/unit-12-homework-1.pdf',
  },
  {
    id: 'kid-12-homework-u12-hw2',
    title: 'Unit 12 Homework 2 — Reading & Comprehension — Nail Art',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: Unit 12 Homework 2 — “Tiny Art on Every Fingertip” reading passage, word choice, unscrambling and short answers (15 questions) with printable PDF. No answer key on the page. Only visible once shared.',
    href: './rfc3/unit-12-homework-2.html',
    drillSlug: 'unit-12-homework-2.html',
    shareDoc: 'hw-kid12-u12-hw2',
    hideUntilShared: true,
    printPdf: './rfc3/unit-12-homework-2.pdf',
  },
  {
    id: 'kid-12-reading-1',
    title: 'Reading Test 1 — Department Store, Science Lab & Festival Letter',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 3 texts (Carter’s Department Store advert, science-lab announcement, Milton Academy festival letter) — 18 questions. Interactive answers plus teacher key. Only visible once shared.',
    href: './rfc3/reading-test-1.html',
    drillSlug: 'reading-test-1.html',
    shareDoc: 'hw-kid12-reading-1',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-reading-2',
    title: 'Reading Test 2 — Coral Reefs, Sherlock Holmes & Eclipses',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 3 texts (coral reefs, Sherlock Holmes, solar & lunar eclipses) — 24 questions. Interactive answers plus teacher key. Only visible once shared.',
    href: './rfc3/reading-test-2.html',
    drillSlug: 'reading-test-2.html',
    shareDoc: 'hw-kid12-reading-2',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-reading-3',
    title: 'Reading Test 3 — Festival, Basketball Story & Current Events Day',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 3 texts (school festival announcement, Bill’s basketball story, Current Events Awareness Day) — 17 questions. Interactive answers plus teacher key. Only visible once shared.',
    href: './rfc3/reading-test-3.html',
    drillSlug: 'reading-test-3.html',
    shareDoc: 'hw-kid12-reading-3',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-reading-4',
    title: 'Reading Test 4 — Tug-of-War, Citronella Oil & Lascaux Caves',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 3 texts (tug-of-war, citronella oil, Lascaux caves) — 23 questions. Interactive answers plus teacher key (Q7 and Q17 corrected from the supplied key — see the key note on the page). Only visible once shared.',
    href: './rfc3/reading-test-4.html',
    drillSlug: 'reading-test-4.html',
    shareDoc: 'hw-kid12-reading-4',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-speaking-1',
    title: 'Speaking Test 1 — The Double-Booked Room',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: problem-and-solution speaking task (the hotel Lake Room is double-booked) with prompt playback, prepare/speak timers and the teacher rubric. 30s prepare · 60s speak. Only visible once shared.',
    href: './rfc3/speaking-test-1.html',
    drillSlug: 'speaking-test-1.html',
    shareDoc: 'hw-kid12-speaking-1',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-speaking-2',
    title: 'Speaking Test 2 — Low Salary or More Vacation?',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: opinion speaking task (low salary vs. lots of vacation time) with prepare/speak timers and the teacher rubric. 15s prepare · 60s speak. Only visible once shared.',
    href: './rfc3/speaking-test-2.html',
    drillSlug: 'speaking-test-2.html',
    shareDoc: 'hw-kid12-speaking-2',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-speaking-3',
    title: 'Speaking Test 3 — Ten Random Questions',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: ten random speaking questions (where you live, city vs. country, house colors, shopping) with per-question practice notes, timers and the teacher rubric. 15s prepare · 60s speak per question. Only visible once shared.',
    href: './rfc3/speaking-test-3.html',
    drillSlug: 'speaking-test-3.html',
    shareDoc: 'hw-kid12-speaking-3',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-speaking-4',
    title: 'Speaking Test 4 — Margie’s Birdhouse Story',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: picture-story retell — listen once, then retell the story of Margie and her dad building a birdhouse from four pictures. Practice timer, teacher rubric and story script included. Only visible once shared.',
    href: './rfc3/speaking-test-4.html',
    drillSlug: 'speaking-test-4.html',
    shareDoc: 'hw-kid12-speaking-4',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-writing-1',
    title: 'Extended Writing 1 — Using Writing Prompts (Math)',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: 18 math writing prompts — choose one topic and write (counting to a million, your favorite shape, a cooking word problem). Teacher strategies and rubric included. Only visible once shared.',
    href: './rfc3/extended-writing-1.html',
    drillSlug: 'extended-writing-1.html',
    shareDoc: 'hw-kid12-writing-1',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-writing-2',
    title: 'Extended Writing 2 — What Banks Do',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: opening questions and key points about banks, the money-cycle diagram, and a writing task about saving money with a bank account. Only visible once shared.',
    href: './rfc3/extended-writing-2.html',
    drillSlug: 'extended-writing-2.html',
    shareDoc: 'hw-kid12-writing-2',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-writing-3',
    title: 'Extended Writing 3 — The Meaning of Money',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: what money is and how earning power grows, plus Zing’s six money problems — choose two to answer. Only visible once shared.',
    href: './rfc3/extended-writing-3.html',
    drillSlug: 'extended-writing-3.html',
    shareDoc: 'hw-kid12-writing-3',
    hideUntilShared: true,
  },
  {
    id: 'kid-12-writing-4',
    title: 'Extended Writing 4 — What’s the Price?',
    kind: 'Online homework',
    description: 'RFC3 / Listening 6: supply-and-demand vocabulary, then predict what happens to three prices (fireworks, holiday ornaments, gasoline) and explain why. Only visible once shared.',
    href: './rfc3/extended-writing-4.html',
    drillSlug: 'extended-writing-4.html',
    shareDoc: 'hw-kid12-writing-4',
    hideUntilShared: true,
  },
];

// Kid 10 — Reading Future Create 2 worksheets, served from public/rfc-create2/.
// Same self-contained pattern as Kid 9 (rfc-create1): embedded data, inline
// scripts only, back-to-CMC chrome, teacher-gated keys, share/print, and
// drill_attempts submissions under the rfc-create2 source.
const kid10Resources: KidGradeMaterial[] = [
  {
    id: 'kid-10-rfc2-syllabus',
    title: 'Reading Future Create 2 · Course Syllabus',
    kind: 'Course syllabus',
    description: 'Publisher course syllabus PDF for Reading Future Create 2 (16 units). Opens the preserved PDF shipped with this site.',
    href: './rfc-create2/kid10-reading-future-create-2-syllabus.pdf',
  },
  {
    id: 'kid-10-rfc2-word-list',
    title: 'Reading Future Create 2 · Word List',
    kind: 'Vocabulary list',
    description: 'Interactive vocabulary reference for all 16 units — parts of speech, definitions and sample sentences. Select a unit and review on screen or print.',
    href: './rfc-create2/word-list.html',
    units: 16,
  },
  {
    id: 'kid-10-rfc2-dictation',
    title: 'Reading Future Create 2 · Dictation Sheet',
    kind: 'Dictation worksheet',
    description: 'Play the unit audio track and fill all 20 blanks. Spelling-tolerant, multi-word aware, auto-scored, with a teacher key and print/PDF. 16 units.',
    href: './rfc-create2/dictation.html',
    units: 16,
  },
  {
    id: 'kid-10-rfc2-unscramble',
    title: 'Reading Future Create 2 · Unscramble Sheet',
    kind: 'Unscramble sheet',
    description: 'Rebuild scrambled sentences A–D from word chunks and place each one in the correct gap ①–④ of the passage. Auto-graded with instant feedback. 16 units.',
    href: './rfc-create2/unscramble.html',
    units: 16,
  },
  {
    id: 'kid-10-rfc2-unit-test',
    title: 'Reading Future Create 2 · Unit Test',
    kind: 'Review test',
    description: 'Full unit tests across 16 units: Section A word bank (two words not used), Section B match or unscramble, Section C reading comprehension. Auto-graded against the publisher answer key.',
    href: './rfc-create2/unit-test.html',
    units: 16,
  },
  {
    id: 'kid-10-rfc2-review-tests',
    title: 'Reading Future Create 2 · Review Tests 1–4',
    kind: 'Review test',
    description: 'Four interactive review tests across Units 1–16: vocabulary word bank, multiple choice, cloze gaps, sentence unscramble and written responses with model answers. Auto-graded.',
    href: './rfc-create2/review-tests.html',
    units: 4,
  },
];

const kidGradeResources = ([
  plannedGrade(5),
  { grade: 6, status: 'available', materials: kid6Resources },
  { grade: 7, status: 'available', materials: kid7Resources },
  { grade: 8, status: 'available', materials: kid8Resources },
  { grade: 9, status: 'available', materials: kid9Resources },
  { grade: 10, status: 'available', materials: kid10Resources },
  { grade: 11, status: 'available', materials: kid11Resources },
  { grade: 12, status: 'available', materials: kid12Resources },
].sort((a, b) => a.grade - b.grade)) as KidGradeResource[];

export const KID_GRADE_RESOURCES: KidGradeResource[] = kidGradeResources;
