// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ASSISTANT_DAILY_LIMIT,
  askAssistant,
  assistantPrompt,
  openAssistant,
  OPEN_ASSISTANT_EVENT,
  remainingAssistantUses,
  type AssistantMessage,
} from './pageAssistant';

const USAGE_KEY = 'cmc-page-assistant-usage';

function seedUsage(count: number) {
  const day = new Date().toISOString().slice(0, 10);
  window.localStorage.setItem(USAGE_KEY, JSON.stringify({ day, count }));
}

beforeEach(() => {
  window.localStorage.clear();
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

  it('maps a not-enabled backend to unavailable (the honest setup state)', async () => {
    const generator = vi.fn(async () => {
      throw new Error('403 permission denied: service not enabled for this project');
    });
    const result = await askAssistant([{ role: 'user', content: 'hi' }], { generator });
    expect(result).toMatchObject({ ok: false, reason: 'unavailable' });
  });

  it('maps a 429 to quota', async () => {
    const generator = vi.fn(async () => {
      throw new Error('429 RESOURCE_EXHAUSTED quota exceeded');
    });
    const result = await askAssistant([{ role: 'user', content: 'hi' }], { generator });
    expect(result).toMatchObject({ ok: false, reason: 'quota' });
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
