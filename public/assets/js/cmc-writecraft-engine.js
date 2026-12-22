/* WriteCraft's private, deterministic writing tools.
   No network, clock, randomness, or personal data is used by these functions.
   The page controller supplies storage and the optional AI layer separately. */

export const WRITECRAFT_PORTFOLIO_VERSION = 1;
export const WRITECRAFT_MAX_ENTRIES = 60;
export const WRITECRAFT_MAX_TEXT = 12000;
export const WRITECRAFT_MIN_STORY_WORDS = 35;
export const WRITECRAFT_WEEKLY_MAX_NAME = 120;
export const WRITECRAFT_WEEKLY_MAX_SCHOOL_ID = 100;

const CONNECTIVES = [
  'because', 'although', 'however', 'therefore', 'for example', 'for instance',
  'meanwhile', 'furthermore', 'in addition', 'as a result', 'first', 'finally',
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'if', 'then', 'so', 'to', 'of', 'in',
  'on', 'at', 'by', 'for', 'with', 'about', 'as', 'into', 'than', 'that', 'this',
  'these', 'those', 'it', 'its', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'am', 'do', 'does', 'did', 'have', 'has', 'had', 'i', 'you', 'he', 'she', 'we',
  'they', 'me', 'him', 'her', 'us', 'them', 'my', 'your', 'his', 'their', 'our',
  'not', 'no', 'yes', 'can', 'could', 'should', 'would', 'will', 'may', 'might',
  'must', 'there', 'here', 'what', 'which', 'who', 'when', 'where', 'why', 'how',
  'from', 'up', 'down', 'out', 'over', 'under', 'again', 'very', 'just', 'also',
]);

const SPELLING = new Map([
  ['alot', 'a lot'], ['definately', 'definitely'], ['seperate', 'separate'],
  ['recieve', 'receive'], ['occured', 'occurred'], ['accomodate', 'accommodate'],
  ['neccessary', 'necessary'], ['beleive', 'believe'], ['goverment', 'government'],
  ['enviroment', 'environment'], ['existance', 'existence'], ['independant', 'independent'],
]);

const THIRD_PERSON = new Map([
  ['go', 'goes'], ['do', 'does'], ['have', 'has'], ['watch', 'watches'],
  ['wash', 'washes'], ['study', 'studies'], ['try', 'tries'], ['read', 'reads'],
  ['walk', 'walks'], ['play', 'plays'], ['write', 'writes'], ['eat', 'eats'],
  ['see', 'sees'], ['make', 'makes'], ['take', 'takes'], ['come', 'comes'],
]);

const BASE_VERB = new Map([
  ['goes', 'go'], ['does', 'do'], ['has', 'have'], ['watches', 'watch'],
  ['washes', 'wash'], ['studies', 'study'], ['tries', 'try'], ['reads', 'read'],
  ['walks', 'walk'], ['plays', 'play'], ['writes', 'write'], ['eats', 'eat'],
  ['sees', 'see'], ['makes', 'make'], ['takes', 'take'], ['comes', 'come'],
  ['is', 'are'], ['was', 'were'],
]);

export function countWords(text) {
  const matches = String(text || '').match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu);
  return matches ? matches.length : 0;
}

export function splitSentences(text) {
  const value = String(text || '').trim();
  if (!value) return [];
  return value.split(/(?<=[.!?])\s+|\n+/).map((part) => part.trim()).filter(Boolean);
}

function paragraphs(text) {
  return String(text || '').split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean);
}

function uniqueRatio(words) {
  if (!words.length) return 0;
  return new Set(words.map((word) => word.toLowerCase())).size / words.length;
}

function connectivesIn(text) {
  const lower = String(text || '').toLowerCase();
  return CONNECTIVES.filter((phrase) => lower.includes(phrase));
}

/** A short, honest first read. It never assigns a TOEFL band or a grade. */
export function analyseWriting(text, options = {}) {
  const value = String(text || '').trim().slice(0, WRITECRAFT_MAX_TEXT);
  const minWords = Number.isFinite(options.minWords) ? options.minWords : WRITECRAFT_MIN_STORY_WORDS;
  const words = value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu) || [];
  const sentences = splitSentences(value);
  const paras = paragraphs(value);
  const contentWords = words.map((word) => word.toLowerCase()).filter((word) => !STOP_WORDS.has(word));
  const repeated = contentWords.filter((word, index) => contentWords.indexOf(word) !== index);
  const linkers = connectivesIn(value);
  const firstWords = sentences.map((sentence) => (sentence.match(/[\p{L}]+/u) || [''])[0].toLowerCase());
  const repeatedOpenings = firstWords.length > 1 && new Set(firstWords).size < firstWords.length;
  const stats = {
    words: words.length,
    sentences: sentences.length,
    paragraphs: paras.length,
    averageSentence: sentences.length ? Math.round((words.length / sentences.length) * 10) / 10 : 0,
    uniqueRatio: Math.round(uniqueRatio(words) * 100),
  };
  const suggestions = [];
  const strengths = [];

  if (!words.length) {
    return {
      ok: false,
      reason: 'empty',
      stats,
      suggestions: ['Write a few sentences about what you see, what happens, and how the character feels.'],
      strengths: [],
    };
  }

  if (words.length < minWords) {
    suggestions.push(`Add ${minWords - words.length} more word${minWords - words.length === 1 ? '' : 's'} to reach the ${minWords}-word story target.`);
  } else {
    strengths.push(`You reached the ${minWords}-word target with ${words.length} words.`);
  }
  if (sentences.length > 1) strengths.push('Your writing contains more than one complete thought.');
  if (linkers.length) strengths.push(`You used linking language such as “${linkers[0]}”.`);
  if (stats.uniqueRatio >= 65 && words.length >= 12) strengths.push('Your word choices are varied rather than repetitive.');

  if (words.length >= 45 && paras.length === 1) {
    suggestions.push('For a longer story, divide the action into two paragraphs: what happens, then how it ends.');
  }
  if (repeatedOpenings) {
    suggestions.push('Vary some sentence openings so the reader does not hear the same rhythm every time.');
  }
  if (words.length >= 45 && !linkers.length) {
    suggestions.push('Add a linking phrase such as “because”, “for example”, or “meanwhile” to show how ideas connect.');
  }
  if (repeated.length >= 3) {
    suggestions.push(`Try a precise replacement for the repeated word “${repeated[0]}” instead of using it again.`);
  }
  const grammar = detectGrammar(value);
  if (grammar.issues.length) {
    suggestions.push(`Check ${grammar.issues.length} common grammar or punctuation issue${grammar.issues.length === 1 ? '' : 's'} with Grammar Detective.`);
  }
  if (!suggestions.length && words.length >= minWords) {
    suggestions.push('Read the ending aloud. Does it clearly show what changed or how the character feels?');
  }

  return {
    ok: true,
    stats,
    suggestions: suggestions.slice(0, 3),
    strengths: strengths.slice(0, 3),
  };
}

function matchAll(pattern, text, callback) {
  for (const match of text.matchAll(pattern)) callback(match);
}

/** Find conservative, explainable common-rule fixes with exact text offsets. */
export function detectGrammar(text) {
  const value = String(text || '').slice(0, WRITECRAFT_MAX_TEXT);
  const candidates = [];
  const add = (start, end, replacement, rule, category = 'grammar', priority = 2) => {
    if (start < 0 || end <= start || end > value.length || replacement === value.slice(start, end)) return;
    candidates.push({ start, end, replacement, rule, category, priority });
  };

  matchAll(/\bi\b/g, value, (match) => {
    add(match.index, match.index + match[0].length, 'I', 'Use a capital letter for the pronoun “I”.', 'capitalisation', 0);
  });

  matchAll(/\b([a-z]+)\s+\1\b/gi, value, (match) => {
    add(match.index, match.index + match[0].length, match[1], 'Remove the repeated word.', 'repetition', 1);
  });

  matchAll(/(^|[.!?]["')\]]?\s+|\n+\s*)([a-z])/gm, value, (match) => {
    const start = match.index + match[1].length;
    add(start, start + 1, match[2].toUpperCase(), 'Start a new sentence with a capital letter.', 'capitalisation', 3);
  });

  matchAll(/ {2,}/g, value, (match) => {
    add(match.index, match.index + match[0].length, ' ', 'Use one space between words.', 'spacing');
  });
  matchAll(/[ \t]+([,.!?;:])/g, value, (match) => {
    const start = match.index + match[0].length - 1;
    add(start - (match[0].length - 1), start + 1, match[1], 'Place punctuation directly after the word.', 'punctuation');
  });
  matchAll(/\.{2,}/g, value, (match) => {
    add(match.index, match.index + match[0].length, '.', 'Use one full stop, not repeated full stops.', 'punctuation');
  });

  // A missing final mark is checked per paragraph, not after every abbreviation.
  const paragraphPattern = /[^\n]+(?:\n(?!\s*\n)[^\n]+)*/g;
  matchAll(paragraphPattern, value, (match) => {
    const block = match[0];
    const trailing = block.match(/\s+$/);
    const contentEnd = match.index + block.length - (trailing ? trailing[0].length : 0);
    const last = value[contentEnd - 1];
    if (last && /[\p{L}\p{N}]/u.test(last)) {
      add(contentEnd - 1, contentEnd, `${last}.`, 'Add a full stop or another end mark to complete the sentence.', 'punctuation', 4);
    }
  });

  const vowelSoundExceptions = ['hour', 'heir', 'honest', 'honor', 'honour'];
  const consonantSoundExceptions = ['one', 'once', 'european', 'university', 'user', 'unicorn', 'unit', 'uniform', 'eulogy'];
  matchAll(/\ba\s+([a-z]+)/gi, value, (match) => {
    const word = match[1];
    const lower = word.toLowerCase();
    const needsAn = (/^[aeiou]/.test(lower) && !consonantSoundExceptions.includes(lower)) || vowelSoundExceptions.includes(lower);
    if (needsAn) add(match.index, match.index + match[0].length, `${match[0][0]}n ${word}`, 'Use “an” before this vowel sound.', 'article');
  });
  matchAll(/\ban\s+([a-z]+)/gi, value, (match) => {
    const word = match[1];
    const lower = word.toLowerCase();
    const consonant = /^[bcdfghjklmnpqrstvwxyz]/.test(lower);
    const initialism = word.length > 1 && word === word.toUpperCase();
    const needsA = (consonant && !vowelSoundExceptions.includes(lower) && !initialism) || consonantSoundExceptions.includes(lower);
    if (needsA) add(match.index, match.index + match[0].length, `${match[0][0] === 'A' ? 'A' : 'a'} ${word}`, 'Use “a” before this consonant sound.', 'article');
  });

  matchAll(/\btheir\s+(is|are|was|were)\b/gi, value, (match) => {
    add(match.index, match.index + match[0].length, `there ${match[1]}`, 'Use “there” for existence or a place; “their” shows possession.', 'word choice');
  });
  matchAll(/\b([\p{L}][\p{L}'-]*\s+and\s+[\p{L}][\p{L}'-]*)\s+(is|was|has|does)\b/giu, value, (match) => {
    const verbs = { is: 'were', was: 'were', has: 'have', does: 'do' };
    const verb = verbs[match[2].toLowerCase()];
    add(match.index, match.index + match[0].length, `${match[1]} ${verb}`, `Use “${verb}” with the compound subject “${match[1]}”.`, 'subject–verb agreement', 0);
  });
  matchAll(/\b(I|he|she|it)\s+(are|is|were|have)\b/gi, value, (match) => {
    const subject = match[1];
    const canonical = subject.toLowerCase();
    const given = match[2].toLowerCase();
    let verb = canonical === 'i' ? 'am' : 'is';
    if (given === 'were') verb = 'was';
    if (given === 'have' && canonical !== 'i') verb = 'has';
    if (given === 'have' && canonical === 'i') verb = 'have';
    if (given === 'is' && canonical === 'i') verb = 'am';
    add(match.index, match.index + match[0].length, `${subject} ${verb}`, `Use “${verb}” with the subject “${subject}”.`, 'subject–verb agreement');
  });
  matchAll(/\b(you|we|they)\s+(is|has|was)\b/gi, value, (match) => {
    const subject = match[1];
    const verb = match[2].toLowerCase() === 'is' ? 'are' : match[2].toLowerCase() === 'has' ? 'have' : 'were';
    add(match.index, match.index + match[0].length, `${subject} ${verb}`, `Use “${verb}” with the subject “${subject}”.`, 'subject–verb agreement');
  });
  matchAll(/\b(he|she|it)\s+([a-z]+)\b/gi, value, (match) => {
    const verb = match[2].toLowerCase();
    if (THIRD_PERSON.has(verb)) {
      add(match.index, match.index + match[0].length, `${match[1]} ${THIRD_PERSON.get(verb)}`, `Use “${THIRD_PERSON.get(verb)}” with “${match[1]}”.`, 'subject–verb agreement');
    }
  });
  matchAll(/\b(I|you|we|they)\s+([a-z]+)\b/gi, value, (match) => {
    const verb = match[2].toLowerCase();
    if (BASE_VERB.has(verb) && !['is', 'was'].includes(verb)) {
      add(match.index, match.index + match[0].length, `${match[1]} ${BASE_VERB.get(verb)}`, `Use the base verb “${BASE_VERB.get(verb)}” after “${match[1]}”.`, 'subject–verb agreement');
    }
  });

  matchAll(new RegExp(`\\b(${Array.from(SPELLING.keys()).join('|')})\\b`, 'gi'), value, (match) => {
    const lower = match[1].toLowerCase();
    add(match.index, match.index + match[0].length, SPELLING.get(lower), `The standard spelling is “${SPELLING.get(lower)}”.`, 'spelling');
  });

  candidates.sort((a, b) => a.start - b.start || a.priority - b.priority || a.end - b.end);
  const issues = [];
  for (const candidate of candidates) {
    const overlaps = issues.some((issue) => candidate.start < issue.end && candidate.end > issue.start);
    if (!overlaps) issues.push({
      id: `${candidate.category.replace(/[^a-z]+/gi, '-')}-${candidate.start}`,
      start: candidate.start,
      end: candidate.end,
      original: value.slice(candidate.start, candidate.end),
      replacement: candidate.replacement,
      rule: candidate.rule,
      category: candidate.category,
    });
  }
  return { ok: true, text: value, issues, count: issues.length };
}

export function applyGrammarFixes(text, issues) {
  const value = String(text || '');
  const sorted = [...issues].sort((a, b) => b.start - a.start || b.end - a.end);
  let corrected = value;
  let lastStart = value.length + 1;
  for (const issue of sorted) {
    if (!Number.isInteger(issue.start) || !Number.isInteger(issue.end)) continue;
    if (issue.start < 0 || issue.end > value.length || issue.start >= issue.end || issue.end > lastStart) continue;
    corrected = corrected.slice(0, issue.start) + String(issue.replacement ?? '') + corrected.slice(issue.end);
    lastStart = issue.start;
  }
  return corrected;
}

function validWritingDate(value) {
  const date = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

/** Validate the student-owned weekly form without silently accepting bad data. */
export function normaliseWeeklySubmission(input) {
  const source = input && typeof input === 'object' ? input : {};
  const name = String(source.name || '').trim();
  const schoolId = String(source.schoolId || '').trim();
  const writingDate = String(source.date || source.writingDate || '').trim();
  const writing = String(source.writing || source.text || '').trim();
  const errors = [];
  if (!name) errors.push('name');
  if (name.length > WRITECRAFT_WEEKLY_MAX_NAME) errors.push('name-too-long');
  if (!schoolId) errors.push('schoolId');
  if (schoolId.length > WRITECRAFT_WEEKLY_MAX_SCHOOL_ID) errors.push('schoolId-too-long');
  if (!validWritingDate(writingDate)) errors.push('date');
  if (!writing) errors.push('writing');
  if (writing.length > WRITECRAFT_MAX_TEXT) errors.push('writing-too-long');
  return {
    ok: errors.length === 0,
    errors,
    value: {
      name: name.slice(0, WRITECRAFT_WEEKLY_MAX_NAME),
      schoolId: schoolId.slice(0, WRITECRAFT_WEEKLY_MAX_SCHOOL_ID),
      date: writingDate.slice(0, 10),
      writing: writing.slice(0, WRITECRAFT_MAX_TEXT),
    },
  };
}

/** The teacher record is deliberately plain text, not HTML or a formatted document. */
export function weeklySubmissionText(input) {
  const result = normaliseWeeklySubmission(input);
  if (!result.ok) return '';
  const { name, schoolId, date, writing } = result.value;
  return [
    'WriteCraft Weekly Writing Submission',
    `Name: ${name}`,
    `School ID: ${schoolId}`,
    `Date: ${date}`,
    '',
    'Weekly writing:',
    writing,
  ].join('\n');
}

function filePart(value) {
  return String(value || '').normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'student';
}

export function weeklySubmissionFileName(input, submissionId = '') {
  const result = normaliseWeeklySubmission(input);
  if (!result.ok) return 'writecraft-weekly.txt';
  const id = filePart(submissionId).slice(0, 80);
  return `writecraft-weekly-${result.value.date}-${filePart(result.value.schoolId)}-${id}.txt`;
}

export function normalisePortfolioEntry(input, index = 0) {
  if (!input || typeof input !== 'object') return null;
  const text = String(input.text || '').trim().slice(0, WRITECRAFT_MAX_TEXT);
  const title = String(input.title || 'Untitled writing').trim().slice(0, 120) || 'Untitled writing';
  const category = ['coach', 'grammar', 'picture', 'weekly'].includes(input.category) ? input.category : 'coach';
  const createdAt = typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt))
    ? new Date(input.createdAt).toISOString() : new Date(0).toISOString();
  const id = String(input.id || `restored-${index}-${createdAt}`).slice(0, 100);
  const entry = {
    id,
    title,
    text,
    category,
    picture: String(input.picture || '').slice(0, 80),
    notes: String(input.notes || '').slice(0, 2000),
    createdAt,
    updatedAt: typeof input.updatedAt === 'string' && !Number.isNaN(Date.parse(input.updatedAt))
      ? new Date(input.updatedAt).toISOString() : createdAt,
  };
  if (category === 'weekly') {
    entry.studentName = String(input.studentName || '').trim().slice(0, WRITECRAFT_WEEKLY_MAX_NAME);
    entry.schoolId = String(input.schoolId || '').trim().slice(0, WRITECRAFT_WEEKLY_MAX_SCHOOL_ID);
    entry.writingDate = validWritingDate(input.writingDate) ? input.writingDate : '';
  }
  return entry;
}

export function parsePortfolio(raw) {
  if (!raw) return [];
  let data;
  try { data = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return []; }
  const list = Array.isArray(data) ? data : data && Array.isArray(data.entries) ? data.entries : [];
  const seen = new Set();
  return list.map((entry, index) => normalisePortfolioEntry(entry, index))
    .filter((entry) => entry && entry.text)
    .filter((entry) => {
      if (seen.has(entry.id)) return false;
      seen.add(entry.id);
      return true;
    })
    .slice(0, WRITECRAFT_MAX_ENTRIES)
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function portfolioSummary(entries) {
  const list = Array.isArray(entries) ? entries : [];
  return {
    entries: list.length,
    words: list.reduce((total, entry) => total + countWords(entry.text), 0),
    pictures: list.filter((entry) => entry.category === 'picture').length,
  };
}

/** A structured prompt, never an automatic story or a claim about an unseen image. */
export function pictureStoryGuide(scene, notes = '') {
  const title = scene && scene.title ? scene.title : 'your picture';
  const detail = String(notes || '').trim();
  return {
    title: `Write about ${title}`,
    opening: detail ? `Begin with “${detail.split(/[.!\n]/)[0].slice(0, 90)}” or describe who or what is in the picture.` : 'Begin by naming who or what is in the picture and where it is.',
    middle: 'Describe one action or problem, and explain what happens next.',
    ending: 'End with how the character feels and what changes.',
    target: `Aim for ${WRITECRAFT_MIN_STORY_WORDS}–80 words in 3–5 sentences.`,
  };
}
