// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASSISTANT_DAILY_LIMIT,
  askAssistant,
  assistantBackend,
  assistantPrompt,
  createDirectGeminiGenerator,
  openAssistant,
  OPEN_ASSISTANT_EVENT,
  remainingAssistantUses,
  type AssistantMessage,
} from './pageAssistant';

const USAGE_KEY = 'cmc-page-assistant-usage';

function localDayOf(date: Date): string {
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${mm}-${dd}`;
}

function seedUsage(count: number, day: string = localDayOf(new Date())) {
  window.localStorage.setItem(USAGE_KEY, JSON.stringify({ day, count }));
}

beforeEach(() => {
  window.localStorage.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('assistantPrompt', () => {
  it('carries the guard rails, site map and context', () => {
    const prompt = assistantPrompt([{ role: 'user', content: 'Where are the Grade 5 games?' }], 'kid-grades');
    expect(prompt).toContain('Nova');
    expect(prompt).toContain('120 words');
    expect(prompt).toContain('Kid Grades 1-12');
    expect(prompt).toContain('Brain Lounge');
    expect(prompt).toContain('kid-grades');
    expect(prompt).toContain('Student: Where are the Grade 5 games?');
    expect(prompt).toContain('Nova:');
  });

  it('trims an over-long transcript to the last 12 messages', () => {
    const messages: AssistantMessage[] = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: `message-${i}`,
    }));
    const prompt = assistantPrompt(messages);
    expect(prompt).not.toContain('message-0');
    expect(prompt).toContain('message-19');
  });
});

describe('askAssistant', () => {
  it('answers through the injected generator and spends one daily use', async () => {
    let captured = '';
    const generator = vi.fn(async (prompt: string) => {
      captured = prompt;
      return '  Brain Lounge has your Grade 5 games.  ';
    });
    const result = await askAssistant([{ role: 'user', content: 'Where are Grade 5 games?' }], { generator });
    expect(result).toEqual({ ok: true, text: 'Brain Lounge has your Grade 5 games.' });
    expect(captured).toContain('Where are Grade 5 games?');
    expect(generator).toHaveBeenCalledTimes(1);
    expect(remainingAssistantUses()).toBe(ASSISTANT_DAILY_LIMIT - 1);
  });

  it('a fully spent limit from yesterday (local day) does not block today', async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    seedUsage(ASSISTANT_DAILY_LIMIT, localDayOf(yesterday));
    expect(remainingAssistantUses()).toBe(ASSISTANT_DAILY_LIMIT);
    const generator = vi.fn(async () => 'fresh day answer');
    const result = await askAssistant([{ role: 'user', content: 'new day question' }], { generator });
    expect(result).toEqual({ ok: true, text: 'fresh day answer' });
    expect(remainingAssistantUses()).toBe(ASSISTANT_DAILY_LIMIT - 1);
  });

  it('refuses with reason quota once the daily limit is spent, without calling the model', async () => {
    seedUsage(ASSISTANT_DAILY_LIMIT);
    const generator = vi.fn(async () => 'should not happen');
    const result = await askAssistant([{ role: 'user', content: 'one more?' }], { generator });
    expect(result).toMatchObject({ ok: false, reason: 'quota' });
    expect(generator).not.toHaveBeenCalled();
  });

  it('rejects empty conversations before any model call', async () => {
    const generator = vi.fn(async () => 'x');
    expect(await askAssistant([], { generator })).toMatchObject({ ok: false, reason: 'empty' });
    expect(await askAssistant([{ role: 'assistant', content: 'hello?' }], { generator })).toMatchObject({
      ok: false,
      reason: 'empty',
    });
    expect(generator).not.toHaveBeenCalled();
  });

  it('maps a not-enabled backend to unavailable with its status and backend', async () => {
    const generator = vi.fn(async () => {
      throw new Error('403 permission denied: service not enabled for this project');
    });
    const result = await askAssistant([{ role: 'user', content: 'hi' }], { generator });
    expect(result).toMatchObject({ ok: false, reason: 'unavailable', status: 'not-enabled', backend: 'firebase' });
  });

  it('maps a 429 to quota', async () => {
    const generator = vi.fn(async () => {
      throw new Error('429 RESOURCE_EXHAUSTED quota exceeded');
    });
    const result = await askAssistant([{ role: 'user', content: 'hi' }], { generator });
    expect(result).toMatchObject({ ok: false, reason: 'quota' });
  });
});

describe('direct Gemini backend', () => {
  it('posts the prompt with the key header and joins the reply parts', async () => {
    let seenUrl = '';
    let seenInit: RequestInit | undefined;
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      seenUrl = String(url);
      seenInit = init;
      return {
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: 'Hello ' }, { text: 'world' }] } }] }),
        text: async () => '',
      } as Response;
    }) as unknown as typeof fetch;

    const generate = createDirectGeminiGenerator('test-key', fetchImpl);
    await expect(generate('the prompt')).resolves.toBe('Hello world');
    expect(seenUrl).toContain('generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
    const headers = (seenInit?.headers ?? {}) as Record<string, string>;
    expect(headers['x-goog-api-key']).toBe('test-key');
    expect(String(seenInit?.body)).toContain('the prompt');
  });

  it('throws with the HTTP status when Gemini refuses', async () => {
    const fetchImpl = (async () =>
      ({
        ok: false,
        status: 400,
        json: async () => ({}),
        text: async () => 'API key not valid',
      }) as Response) as unknown as typeof fetch;
    const generate = createDirectGeminiGenerator('bad-key', fetchImpl);
    await expect(generate('hi')).rejects.toThrowError(/Gemini API 400/);
  });

  it('askAssistant routes to direct when a key is supplied and labels failures', async () => {
    const fetchMock = vi.fn(async () =>
      ({
        ok: false,
        status: 403,
        json: async () => ({}),
        text: async () => 'API key not valid. Please pass a valid API key.',
      }) as Response,
    );
    vi.stubGlobal('fetch', fetchMock);
    const result = await askAssistant([{ role: 'user', content: 'hi' }], { directKey: 'bad-key' });
    expect(result).toMatchObject({ ok: false, reason: 'unavailable', backend: 'direct', status: 'not-enabled' });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('assistantBackend follows the build-time key', () => {
    vi.stubEnv('VITE_GEMINI_API_KEY', '');
    expect(assistantBackend()).toBe('firebase');
    vi.stubEnv('VITE_GEMINI_API_KEY', 'some-key');
    expect(assistantBackend()).toBe('direct');
  });
});

describe('openAssistant', () => {
  it('dispatches the event the floating panel listens for', () => {
    const listener = vi.fn();
    window.addEventListener(OPEN_ASSISTANT_EVENT, listener);
    openAssistant();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(OPEN_ASSISTANT_EVENT, listener);
  });
});
