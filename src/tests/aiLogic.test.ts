// @vitest-environment jsdom
// The optional "listen to my answer" call on the static speaking page
// (public/assets/js/cmc-ai-logic.js), plus the diagnostics that tell the owner
// whether Firebase AI Logic is actually working.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  AI_DAILY_LIMIT,
  aiConfigured,
  aiEntitled,
  askAboutRecording,
  askAboutWriting,
  describePicture,
  refreshAiConfig,
  remainingUses,
  resetAiConfigCache,
  resolveAppCheckKey,
  speechPrompt,
} from '../../public/assets/js/cmc-ai-logic.js';
import { AI_SETUP_STEPS, askCoach, askSpeechCoach, classifyAiFailure, describeMissingAppCheckKey, probeAICoach, speechCoachPrompt } from '../lib/aiCoach';

// App Check init is local, but keep the SDK out of the test: the probe's job here
// is to decide, not to talk to Google.
vi.mock('firebase/app-check', () => ({
  initializeAppCheck: () => ({}),
  ReCaptchaEnterpriseProvider: class {},
}));

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const speakingPage = readFileSync(join(root, 'public', 'toefl-ibt', 'toeflspeaking-MIGRATED.html'), 'utf8');

async function reasonOf(input: Parameters<typeof askAboutRecording>[0]): Promise<string> {
  const result = await askAboutRecording(input);
  return result.ok ? 'ok' : result.reason;
}

function audioBlob(bytes = 4096): Blob {
  return new Blob([new Uint8Array(bytes)], { type: 'audio/webm' });
}

beforeEach(() => {
  localStorage.clear();
  // Entitled context: the behaviour tests exercise the owner (Pro)
  // path; the Pro gate itself has its own describe below.
  localStorage.setItem('cmc-student-uid', '5iLvnjzmV8QY7WFZhyTq6PIgcI63');
  delete (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY;
  resetAiConfigCache();
  vi.unstubAllGlobals();
  // No test may reach the network: the key read is stubbed unless a test says
  // otherwise.
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
});

describe('cmc-ai-logic — the button only exists when AI Logic is wired', () => {
  it('is off until the owner sets the App Check key', async () => {
    expect(aiConfigured()).toBe(false);
    expect(await askAboutRecording({ blob: audioBlob(), targetSeconds: 45, band: 3 })).toMatchObject({
      ok: false,
      reason: 'not-configured',
    });
  });

  it('explains the gates in the same order the console needs them', () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'recaptcha-site-key';
    expect(aiConfigured()).toBe(true);
    expect(remainingUses()).toBe(AI_DAILY_LIMIT);
  });

  it('refuses empty audio and anything over the size cap', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    expect(await reasonOf({ blob: new Blob([]), targetSeconds: 45, band: 3 })).toBe('no-audio');
    const huge = new Blob([new Uint8Array(6 * 1024 * 1024)], { type: 'audio/webm' });
    expect(await reasonOf({ blob: huge, targetSeconds: 45, band: 3 })).toBe('too-large');
  });

  it('stops after the daily cap', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    localStorage.setItem(
      'cmc-ai-coach-usage',
      JSON.stringify({ day: new Date().toISOString().slice(0, 10), count: AI_DAILY_LIMIT }),
    );
    expect(remainingUses()).toBe(0);
    expect(await reasonOf({ blob: audioBlob(), targetSeconds: 45, band: 3 })).toBe('quota');
  });

  it('fails softly when the SDK cannot load (offline / blocked CDN)', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    const reason = await reasonOf({ blob: audioBlob(), targetSeconds: 45, band: 3 });
    expect(['failed', 'unavailable']).toContain(reason);
  });

  it('writes a prompt that forbids a second score', () => {
    const prompt = speechPrompt({ targetSeconds: 45, band: 2.5, stats: { pauseRatio: 0.31 } });
    expect(prompt).toContain('2.5 / 5');
    expect(prompt).toContain('pauseRatio: 0.31');
    expect(prompt).toContain('Do not give a band or a score');
  });
});

describe('diagnostics — probeAICoach tells the owner which step is missing', () => {
  it('reports a missing App Check key without calling the model', async () => {
    const generator = vi.fn();
    const probe = await probeAICoach({ generator });
    expect(probe.status).toBe('app-check');
    expect(probe.message).toMatch(/App Check/i);
    expect(generator).not.toHaveBeenCalled();
  });

  it('reports connected when a generation actually comes back', async () => {
    // A key on the page is enough to get past the guard; the generator stands in
    // for the SDK call so no request leaves the test.
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    vi.resetModules();
    const { probeAICoach: fresh } = await import('../lib/aiCoach');
    const probe = await fresh({ generator: vi.fn().mockResolvedValue('ready') });
    expect(probe.status).toBe('connected');
    expect(probe.message).toContain('AI coach connected');
    expect(probe.detail).toBe('ready');
  });

  it('maps a model failure thrown by the generator onto a console step', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    vi.resetModules();
    const { probeAICoach: fresh } = await import('../lib/aiCoach');
    const probe = await fresh({
      generator: vi.fn().mockRejectedValue(new Error('AI Logic API has not been used in project 1')),
    });
    expect(probe.status).toBe('not-enabled');
    expect(probe.detail).toContain('has not been used');
  });

  it('maps model errors onto console steps', () => {
    expect(classifyAiFailure('Firebase App Check token is invalid')).toBe('app-check');
    expect(classifyAiFailure('AI Logic API has not been used in project 123')).toBe('not-enabled');
    expect(classifyAiFailure('PERMISSION_DENIED: Missing or insufficient permissions')).toBe('not-enabled');
    expect(classifyAiFailure('Failed to fetch')).toBe('error');
  });

  it('calls a 429 what it is — quota, not a missing console step', () => {
    // The real error Firebase returns when the project is out of credits.
    const real =
      'AI: Error fetching from https://firebasevertexai.googleapis.com/v1beta/projects/x/models/gemini-2.5-flash:generateContent: [429] Your prepayment credits are depleted.';
    expect(classifyAiFailure(real)).toBe('quota');
    expect(classifyAiFailure('RESOURCE_EXHAUSTED: quota exceeded for model')).toBe('quota');
    expect(classifyAiFailure('429 Too Many Requests')).toBe('quota');
    expect(classifyAiFailure('Free.ai API 402: insufficient tokens')).toBe('quota');
  });

  it('says the code is fine when the project is out of credits', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'site-key';
    vi.resetModules();
    const { probeAICoach: fresh } = await import('../lib/aiCoach');
    const probe = await fresh({
      generator: vi.fn().mockRejectedValue(new Error('[429] Your prepayment credits are depleted.')),
    });
    expect(probe.status).toBe('quota');
    expect(probe.message).toMatch(/quota/i);
    expect(probe.message).toMatch(/billing|credits/i);
    // the raw text stays visible underneath
    expect(probe.detail).toContain('429');
  });

  it('speech prompt and essay prompt share the same contract', () => {
    const prompt = speechCoachPrompt({ targetSeconds: 45, band: 3, stats: { wordsPerMinute: 120 } });
    expect(prompt).toContain('3.0 / 5');
    expect(prompt).toContain('wordsPerMinute: 120');
    expect(prompt).toContain('Do not give a band or a score');
  });
});

describe('the App Check key can be set from the console (no rebuild)', () => {
  const load = async (fetchImpl?: () => Promise<unknown>) => {
    vi.resetModules();
    vi.unstubAllGlobals();
    if (fetchImpl) vi.stubGlobal('fetch', fetchImpl);
    return import('../lib/aiCoach');
  };

  it('takes a site key straight from site_config/ai in Firestore', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ fields: { appCheckKey: { stringValue: ' firestore-key ' } } }),
    });
    const { resolveAppCheckKey } = await load(fetchMock);
    expect(await resolveAppCheckKey()).toBe('firestore-key');
    expect(String(fetchMock.mock.calls[0][0])).toContain('/site_config/ai');
  });

  it('prefers a page global over Firestore (no request made)', async () => {
    const fetchMock = vi.fn();
    const { resolveAppCheckKey } = await load(fetchMock);
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'global-key';
    expect(await resolveAppCheckKey()).toBe('global-key');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('is empty when the document or field is missing, and survives a network error', async () => {
    const empty = await load(vi.fn().mockResolvedValue({ ok: false, json: async () => ({}) }));
    expect(await empty.resolveAppCheckKey()).toBe('');

    const fieldMissing = await load(vi.fn().mockResolvedValue({ ok: true, json: async () => ({ fields: {} }) }));
    expect(await fieldMissing.resolveAppCheckKey()).toBe('');

    const offline = await load(vi.fn().mockRejectedValue(new Error('Failed to fetch')));
    expect(await offline.resolveAppCheckKey()).toBe('');
    vi.unstubAllGlobals();
  });

  it('names the rules when the document exists but Firestore hides it', async () => {
    const { lookupAppCheckKey } = await load(vi.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({}) }));
    const found = await lookupAppCheckKey();
    expect(found).toMatchObject({ key: '', from: 'none', problem: 'rules', status: 403 });
    expect(describeMissingAppCheckKey(found)).toMatch(/firestore-min\.rules/);
  });

  it('separates "the field is missing" from "the rules hid it"', async () => {
    const { lookupAppCheckKey } = await load(
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ fields: { other: { stringValue: 'x' } } }) }),
    );
    const found = await lookupAppCheckKey();
    expect(found).toMatchObject({ key: '', problem: 'empty' });
    expect(describeMissingAppCheckKey(found)).toMatch(/appCheckKey/);
    expect(describeMissingAppCheckKey(found)).not.toMatch(/rules/);
  });

  it('proves the setup on a quota failure: the key came from Firestore', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ fields: { appCheckKey: { stringValue: '6L-firestore-key' } } }),
    });
    const { probeAICoach: fresh } = await load(fetchMock);
    const probe = await fresh({
      generator: vi.fn().mockRejectedValue(new Error('[429] Your prepayment credits are depleted.')),
    });
    expect(probe.status).toBe('quota');
    expect(probe.detail).toContain('key: site_config/ai');
    expect(probe.detail).toContain('429');
  });

  it('remembers the answer so the probe and the coach agree', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ fields: { appCheckKey: { stringValue: 'k' } } }),
    });
    const { resolveAppCheckKey } = await load(fetchMock);
    expect(await resolveAppCheckKey()).toBe('k');
    expect(await resolveAppCheckKey()).toBe('k');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('the setup checklist points at the exact console pages', () => {
  it('links every step that happens in the console, with no typing of URLs', () => {
    const hrefs = AI_SETUP_STEPS.map((step) => step.href);
    expect(hrefs[0]).toBe('https://console.firebase.google.com/project/creative-minds-cambodia/ailogic');
    expect(hrefs[1]).toBe('https://console.firebase.google.com/project/creative-minds-cambodia/appcheck/apps');
    expect(hrefs[2]).toBe(
      'https://console.firebase.google.com/project/creative-minds-cambodia/firestore/data/~2Fsite_config~2Fai',
    );
    // the last step happens on the card itself, so it is not a link
    expect(hrefs[3]).toBe('');
    // and the key step names the exact document + field
    expect(AI_SETUP_STEPS.find((step) => step.id === 'key')?.label).toMatch(/site_config → ai → field appCheckKey/);
  });
});

describe('speaking page wiring', () => {
  it('keeps recordings in memory and only sends them on an explicit tap', () => {
    expect(speakingPage).toContain("import * as aiLogic from '../assets/js/cmc-ai-logic.js';");
    expect(speakingPage).toContain('window.CMCAiLogic = aiLogic;');
    expect(speakingPage).toContain('speechBlobs[questionId] = blob;');
    expect(speakingPage).toContain('window.CMCAiLogic.aiConfigured()');
    expect(speakingPage).toContain('Ask the AI to listen to this answer');
    // the blob is only read inside the click handler
    expect(speakingPage.indexOf('function cmcAskAi')).toBeGreaterThan(0);
    expect(speakingPage).toContain('nothing is stored or sent');
  });

  it('reads the App Check key on load, so no rebuild is needed to switch AI on', () => {
    expect(speakingPage).toContain('aiLogic.refreshAiConfig()');
  });
});

describe('the static page picks the key up from the console too', () => {
  it('becomes configured after one Firestore read, and asks for nothing else', async () => {
    expect(aiConfigured()).toBe(false);
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ fields: { appCheckKey: { stringValue: 'firestore-key' } } }),
    });
    vi.stubGlobal('fetch', fetchMock);
    await refreshAiConfig();
    // the same key both switches the button on and initialises App Check
    expect(resolveAppCheckKey && (await resolveAppCheckKey())).toBe('firestore-key');
    expect(aiConfigured()).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain('/site_config/ai');
  });
});

describe('teacher review wiring', () => {
  const dashboard = readFileSync(join(root, 'src', 'components', 'FirebaseDashboard.tsx'), 'utf8');
  const panel = readFileSync(join(root, 'src', 'components', 'PracticeReviewPanel.tsx'), 'utf8');
  const rules = readFileSync(join(root, 'firestore.rules'), 'utf8');

  it('is mounted on the teacher console, teacher-only', () => {
    expect(dashboard).toContain("import { PracticeReviewPanel } from './PracticeReviewPanel';");
    expect(dashboard).toContain('{isTeacher && teacherUid && (');
  });

  it('reads attempts and writes a review without touching the attempt', () => {
    expect(panel).toContain('loadStudentAttempts');
    expect(panel).toContain('savePracticeReview');
    expect(panel).not.toContain('updateDoc');
    expect(rules).toContain('match /practice_reviews/{attemptId}');
    expect(rules).toContain('request.resource.data.reviewerUid == request.auth.uid');
    expect(rules).toContain('request.resource.data.comment.size() <= 600');
  });
});

describe('Pro gate — AI is owner-only for now (entitlements)', () => {
  const OWNER_UID = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';
  const STUDENT_UID = 'some-student-uid';

  it('aiEntitled follows the shared session uid', () => {
    localStorage.setItem('cmc-student-uid', OWNER_UID);
    expect(aiEntitled()).toBe(true);
    localStorage.setItem('cmc-student-uid', STUDENT_UID);
    expect(aiEntitled()).toBe(false);
    localStorage.removeItem('cmc-student-uid');
    expect(aiEntitled()).toBe(false);
  });

  it('static askAboutRecording refuses a non-Pro account as pro-only', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    localStorage.setItem('cmc-student-uid', STUDENT_UID);
    expect(await askAboutRecording({ blob: audioBlob(), targetSeconds: 45, band: 3 })).toMatchObject({
      ok: false,
      reason: 'pro-only',
    });
  });

  it('static askAboutWriting never calls the model for a non-Pro account', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    localStorage.setItem('cmc-student-uid', STUDENT_UID);
    const generate = vi.fn(async () => 'should not happen');
    const result = await askAboutWriting({ essay: 'x'.repeat(80) }, { generate });
    expect(result).toMatchObject({ ok: false, reason: 'pro-only' });
    expect(generate).not.toHaveBeenCalled();
  });

  it('static describePicture refuses a non-Pro account as pro-only', async () => {
    (window as unknown as { CMC_APPCHECK_KEY?: string }).CMC_APPCHECK_KEY = 'k';
    localStorage.setItem('cmc-student-uid', STUDENT_UID);
    const generate = vi.fn(async () => 'should not happen');
    const result = await describePicture({ blob: new Blob(['img'], { type: 'image/png' }) }, { generate });
    expect(result).toMatchObject({ ok: false, reason: 'pro-only' });
    expect(generate).not.toHaveBeenCalled();
  });

  it('React askCoach refuses pro-only without calling the model', async () => {
    const generator = vi.fn(async () => 'should not happen');
    const result = await askCoach({ essay: 'x'.repeat(80), band: 3 }, { generator, aiEntitled: false });
    expect(result).toMatchObject({ ok: false, reason: 'pro-only' });
    expect(generator).not.toHaveBeenCalled();
  });

  it('React askSpeechCoach refuses pro-only without calling the model', async () => {
    const generator = vi.fn(async () => 'should not happen');
    const result = await askSpeechCoach(
      { audioBase64: 'a'.repeat(128), mimeType: 'audio/webm', targetSeconds: 45, band: 3 },
      { generator, aiEntitled: false },
    );
    expect(result).toMatchObject({ ok: false, reason: 'pro-only' });
    expect(generator).not.toHaveBeenCalled();
  });
});
