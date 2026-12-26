// @vitest-environment jsdom
// WriteCraft's four tools share one deterministic engine and one optional AI layer.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  analyseWriting,
  applyGrammarFixes,
  countWords,
  detectGrammar,
  normaliseWeeklySubmission,
  parsePortfolio,
  pictureStoryGuide,
  portfolioSummary,
  splitSentences,
  weeklySubmissionFileName,
  weeklySubmissionText,
  WRITECRAFT_MAX_ENTRIES,
} from '../../public/assets/js/cmc-writecraft-engine.js';
import {
  AI_DAILY_LIMIT,
  askAboutWriting,
  describePicture,
  pictureDescriptionPrompt,
  remainingUses,
  resetAiConfigCache,
  writingCoachPrompt,
} from '../../public/assets/js/cmc-ai-logic.js';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const page = readFileSync(join(root, 'public', 'writequest.html'), 'utf8');
const controller = readFileSync(join(root, 'public', 'assets', 'js', 'cmc-writecraft-page.js'), 'utf8');

function corrections(text: string) {
  const result = detectGrammar(text);
  return applyGrammarFixes(text, result.issues);
}

beforeEach(() => {
  localStorage.clear();
  // Entitled context: AI is Pro (owner) only now — the AI-layer tests
  // below exercise the owner path (see lib/entitlements.ts).
  localStorage.setItem('cmc-student-uid', '5iLvnjzmV8QY7WFZhyTq6PIgcI63');
  delete (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY;
  resetAiConfigCache();
  vi.unstubAllGlobals();
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

describe('WriteCraft private writing coach', () => {
  it('counts words and sentences without treating punctuation as a word', () => {
    expect(countWords('The cat, sat!')).toBe(3);
    expect(splitSentences('One thought. Another thought!')).toHaveLength(2);
  });

  it('gives an empty draft a useful prompt instead of a score', () => {
    const result = analyseWriting('');
    expect(result.ok).toBe(false);
    expect(result.reason).toBe('empty');
    expect(result.suggestions[0]).toMatch(/Write a few sentences/);
  });

  it('names the remaining word target and recognizes linking language', () => {
    const short = analyseWriting('The market is busy. I buy rice because I am hungry.');
    expect(short.ok).toBe(true);
    expect(short.stats.words).toBe(11);
    expect(short.suggestions[0]).toMatch(/24 more words/);
    expect(short.strengths.join(' ')).toMatch(/linking language/);
  });

  it('is deterministic and gives strengths as well as next steps', () => {
    const text = 'The lantern glows above the market. Because the street is quiet, Maya hears every footstep. For example, she hears a bicycle pass. Finally, she feels calm.';
    expect(analyseWriting(text)).toEqual(analyseWriting(text));
    const result = analyseWriting(text);
    expect(result.strengths.length).toBeGreaterThan(0);
    expect(result.suggestions.length).toBeGreaterThan(0);
    expect(result.suggestions.length).toBeLessThanOrEqual(3);
  });
});

describe('Grammar Detective', () => {
  it('fixes sentence capitalization and a missing final stop together', () => {
    expect(corrections('the cat sat on the mat')).toBe('The cat sat on the mat.');
  });

  it('capitalizes I and agrees with a compound subject', () => {
    expect(corrections('i am happy. Maya and Somchai was exploring the courtyard')).toBe(
      'I am happy. Maya and Somchai were exploring the courtyard.',
    );
  });

  it('handles vowel sounds and initialisms without “correcting” valid text', () => {
    expect(corrections('A apple, a hour, an university, an MRI, an hour.')).toBe(
      'An apple, an hour, a university, an MRI, an hour.',
    );
    expect(detectGrammar('An hour is enough. A university is open. An MRI is ready.').issues).toEqual([]);
  });

  it('checks common subject–verb agreement without changing correct sentences', () => {
    expect(corrections('He are ready. They has a book. She go home.')).toBe(
      'He is ready. They have a book. She goes home.',
    );
    expect(detectGrammar('He is ready. They have a book. She goes home.').issues).toEqual([]);
  });

  it('finds repeated words and standard spellings with exact replacements', () => {
    const repeated = detectGrammar('I see the the book.');
    expect(repeated.issues.some((issue) => issue.category === 'repetition')).toBe(true);
    expect(corrections('I recieve the book.')).toBe('I receive the book.');
  });

  it('leaves ambiguous meaning and uncertain corrections alone', () => {
    expect(detectGrammar('Their book is on the table.').issues).toEqual([]);
    expect(detectGrammar('It is their book.').issues).toEqual([]);
  });
});

describe('Writing Portfolio data safeguards', () => {
  it('restores only valid, nonempty entries and removes duplicate IDs', () => {
    const raw = JSON.stringify({ entries: [
      { id: 'one', title: 'A story', text: 'A complete story.', category: 'picture', picture: 'market' },
      { id: 'one', title: 'Duplicate', text: 'Do not keep this.', category: 'coach' },
      { id: 'empty', title: 'Empty', text: '', category: 'coach' },
      null,
    ] });
    const entries = parsePortfolio(raw);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ id: 'one', category: 'picture', picture: 'market' });
    expect(portfolioSummary(entries)).toMatchObject({ entries: 1, pictures: 1 });
  });

  it('caps restored collections and computes word totals', () => {
    const entries = Array.from({ length: WRITECRAFT_MAX_ENTRIES + 5 }, (_, index) => ({
      id: String(index), title: `Piece ${index}`, text: 'one two three', category: 'coach',
    }));
    const restored = parsePortfolio(entries);
    expect(restored).toHaveLength(WRITECRAFT_MAX_ENTRIES);
    expect(portfolioSummary(restored).words).toBe(WRITECRAFT_MAX_ENTRIES * 3);
  });

  it('turns a picture and notes into a writing plan, not an automatic story', () => {
    const guide = pictureStoryGuide({ title: 'Lantern Market' }, 'Lanterns glow above the stalls.');
    expect(guide.title).toContain('Lantern Market');
    expect(guide.opening).toContain('Lanterns glow');
    expect(guide.target).toContain('35–80');
    expect(guide.middle).toMatch(/action or problem/);
  });
});

describe('student-owned weekly portfolio submissions', () => {
  const valid = {
    name: 'Maya',
    schoolId: 'AII-12',
    date: '2026-12-18',
    writing: 'The lanterns glowed above the market. I walked home safely.',
  };

  it('requires name, school ID, a real date, and typed writing', () => {
    expect(normaliseWeeklySubmission(valid).ok).toBe(true);
    expect(normaliseWeeklySubmission({ ...valid, name: '' }).errors).toContain('name');
    expect(normaliseWeeklySubmission({ ...valid, schoolId: '' }).errors).toContain('schoolId');
    expect(normaliseWeeklySubmission({ ...valid, date: '2026-02-30' }).errors).toContain('date');
    expect(normaliseWeeklySubmission({ ...valid, writing: '' }).errors).toContain('writing');
  });

  it('builds a simple plain-text teacher record and a safe file name', () => {
    expect(weeklySubmissionText(valid)).toBe([
      'WriteCraft Weekly Writing Submission',
      'Name: Maya',
      'School ID: AII-12',
      'Date: 2026-12-18',
      '',
      'Weekly writing:',
      valid.writing,
    ].join('\n'));
    expect(weeklySubmissionFileName(valid, 'entry-1')).toBe('writecraft-weekly-2026-12-18-AII-12-entry-1.txt');
  });

  it('restores weekly student metadata without adding client-written Drive status', () => {
    const entries = parsePortfolio(JSON.stringify({ entries: [{
      id: 'weekly-1', title: 'Weekly writing', text: valid.writing, category: 'weekly',
      studentName: valid.name, schoolId: valid.schoolId, writingDate: valid.date,
      submissionStatus: 'submitted', driveFileId: 'drive-file-1',
    }] }));
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({
      category: 'weekly', studentName: 'Maya', schoolId: 'AII-12',
      writingDate: '2026-12-18',
    });
    expect(entries[0]).not.toHaveProperty('submissionStatus');
    expect(entries[0]).not.toHaveProperty('driveFileId');
  });

  it('wires authenticated Drive submission with local fallbacks and all-writing paste blocking', () => {
    for (const id of ['weeklyForm', 'weeklyName', 'weeklySchoolId', 'weeklyDate', 'weeklyText', 'weeklySubmit', 'weeklySave', 'weeklyDownload', 'coachText', 'grammarText', 'pictureNotes', 'pictureText']) {
      expect(page).toContain(`id="${id}"`);
    }
    expect(page).toContain('Submit to Drive');
    expect(page).not.toContain('Drive submission is not enabled');
    expect(page).toContain('Paste and drop are blocked in WriteCraft writing fields');
    expect(page).not.toContain('Paste or write');
    expect(controller).toContain("document.addEventListener('paste', blockWritingPaste, true)");
    expect(controller).toContain('#templateSections textarea');
    expect(controller).toContain('protectWritingFields();');
    expect(controller).toContain("event.inputType === 'insertFromPaste'");
    expect(controller).toContain("event.inputType === 'insertFromDrop'");
    expect(controller).toContain('submitWriteCraftWeekly');
    expect(controller).toContain('CMC_GATE');
    expect(controller).toContain('refreshSession');
    expect(controller).toContain('Authorization: `Bearer ${token}`');
    expect(controller).toContain("byId('weeklySave').addEventListener('click'");
    expect(controller).toContain("byId('weeklyDownload').addEventListener('click', downloadWeeklyText)");
    expect(controller).not.toContain('protectWritingField(');
  });

  it('keeps Drive upload hidden until a qualified, email-bound invite is validated', () => {
    expect(page).toMatch(/id="weeklySubmit"[^>]*\bhidden\b/);
    expect(page).toMatch(/id="weeklyInvitePanel"[^>]*\bhidden\b/);
    for (const id of ['weeklyInvitePanel', 'weeklyInviteStudentEmail', 'weeklyInviteCreate', 'weeklyInviteLinks', 'weeklyInviteCopyAll', 'weeklyInviteClassCreate', 'weeklyInviteClassLinkWrap', 'weeklyInviteClassLink', 'weeklyInviteClassCopy', 'weeklyDriveAccess']) {
      expect(page).toContain(`id="${id}"`);
    }
    expect(controller).toContain('writeCraftInviteAccess');
    expect(controller).toContain('createWriteCraftInvite');
    expect(controller).toContain('submit.hidden = !state.weeklyInviteAllowed');
    expect(controller).toContain('if (!state.weeklyInviteAllowed || !state.weeklyInviteToken)');
    expect(controller).toContain('inviteToken: state.weeklyInviteToken');
    expect(controller).toContain('studentEmail');
    // Whole-class bulk invites: paste a list, get one unique link per student.
    expect(page).toContain('one per line for a whole class');
    expect(page).toContain('Copy all invite links');
    expect(controller).toContain('split(/[\\n,;]+/)');
    expect(controller).toContain('new Set(rawEmails.filter');
    expect(controller).toContain('weeklyCreatedInvites');
    // Teacher-linked class link: one link for the whole class, owner-bound.
    expect(page).toContain('Create my class link (one link for all students)');
    expect(page).toContain('linked to my teacher account');
    expect(controller).toContain('createWeeklyClassLink');
    expect(controller).toContain("body: JSON.stringify({ mode: 'class' })");
    expect(controller).toContain("byId('weeklyInviteClassCreate')");
    expect(controller).not.toContain('RyMam1976@gmail.com');
  });
});

describe('WriteCraft page wiring', () => {
  it('exposes all four tools without replacing the original game views', () => {
    for (const id of ['view-coach', 'view-grammar', 'view-picture', 'view-portfolio', 'view-sentence', 'view-paragraph', 'view-studio', 'view-wordpower', 'view-storyquest']) {
      expect(page).toContain(`id="${id}"`);
    }
    expect(page).toContain('cmc-writecraft-page.js');
    expect(page).toContain('writecraft-tools.css');
  });

  it('keeps AI controls explicitly optional and portfolio saves explicit', () => {
    expect(page).toContain('Optional AI second opinion');
    expect(page).toContain('Optional image description');
    expect(page).toContain('Save to portfolio');
    expect(page).toContain('Nothing is saved automatically');
  });
});

describe('optional WriteCraft AI layer', () => {
  it('writes a prompt that forbids a score and caps the student text', () => {
    const prompt = writingCoachPrompt({ essay: 'x'.repeat(3000), observations: ['12 words'] });
    expect(prompt).toContain('Do NOT give a band, grade, or score');
    expect(prompt).toContain('12 words');
    expect(prompt).toContain('x'.repeat(2400));
    expect(prompt).not.toContain('x'.repeat(2401));
    expect(prompt.length).toBeLessThan(3100);
    expect(pictureDescriptionPrompt()).toMatch(/Do not write the story/);
  });

  it('does not call a model for an empty essay or an unconfigured site', async () => {
    const generate = vi.fn();
    expect(await askAboutWriting({ essay: 'short' }, { generate })).toMatchObject({ ok: false, reason: 'no-essay' });
    expect(generate).not.toHaveBeenCalled();
    expect(await askAboutWriting({ essay: 'This is a sufficiently long student response for the coach.' }, { generate })).toMatchObject({ ok: false, reason: 'not-configured' });
    expect(generate).not.toHaveBeenCalled();
  });

  it('uses an injected generator only after an explicit call and records one use', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    const generate = vi.fn().mockResolvedValue('A clear opening is a strength. Add one detail. Practise linking ideas.');
    const result = await askAboutWriting({ essay: 'This is a sufficiently long student response for the coach.' }, { generate });
    expect(result).toMatchObject({ ok: true });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(remainingUses()).toBe(AI_DAILY_LIMIT - 1);
  });

  it('stops at the shared daily cap', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    localStorage.setItem('cmc-ai-coach-usage', JSON.stringify({ day: new Date().toISOString().slice(0, 10), count: AI_DAILY_LIMIT }));
    const generate = vi.fn();
    expect(await askAboutWriting({ essay: 'This is a sufficiently long student response for the coach.' }, { generate })).toMatchObject({ ok: false, reason: 'quota' });
    expect(generate).not.toHaveBeenCalled();
  });

  it('validates image input and sends an inline image only on request', async () => {
    expect(await describePicture({ blob: new Blob([]) })).toMatchObject({ ok: false, reason: 'no-image' });
    expect(await describePicture({ blob: new Blob(['text'], { type: 'text/plain' }) })).toMatchObject({ ok: false, reason: 'invalid-image' });
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    const generate = vi.fn().mockResolvedValue('Lanterns glow above two stalls. The scene is a market at dusk. Two people walk toward the stalls.');
    const readImage = vi.fn().mockResolvedValue('aW1hZ2U=');
    const result = await describePicture({ blob: new Blob(['image'], { type: 'image/png' }) }, { generate, readImage });
    expect(result).toMatchObject({ ok: true });
    expect(readImage).toHaveBeenCalledTimes(1);
    expect(generate.mock.calls[0][0][0]).toMatchObject({ type: 'inlineData' });
  });
});
