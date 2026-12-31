// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FREEAI_PROXY_URL,
  installFreeAiXhrProxy,
  isFreeAiEmbedChatUrl,
} from './freeAiXhrProxy';

const RealXhr = globalThis.XMLHttpRequest;

class FakeXhr {
  url = '';

  method = '';

  headers: Record<string, string> = {};

  body: unknown = undefined;

  status = 0;

  responseHeaders: Record<string, string> = {};

  listeners = new Map<string, Array<() => void>>();

  asyncFlag: boolean | undefined = undefined;

  open(method: string, url: string | URL, async?: boolean): void {
    this.method = method;
    this.url = String(url);
    this.asyncFlag = async;
  }

  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
  }

  addEventListener(type: string, fn: () => void): void {
    const existing = this.listeners.get(type) ?? [];
    existing.push(fn);
    this.listeners.set(type, existing);
  }

  getResponseHeader(name: string): string | null {
    return this.responseHeaders[name.toLowerCase()] ?? null;
  }

  send(body?: unknown): void {
    this.body = body;
  }

  /** Simulate a completed HTTP response (drives 'load' listeners). */
  finish(status: number, headers: Record<string, string> = {}): void {
    this.status = status;
    for (const [name, value] of Object.entries(headers)) {
      this.responseHeaders[name.toLowerCase()] = value;
    }
    for (const fn of this.listeners.get('load') ?? []) fn();
  }
}

function useFakeXhr() {
  (globalThis as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = FakeXhr;
}

async function flushSends() {
  await Promise.resolve();
  await Promise.resolve();
  await new Promise((resolve) => { setTimeout(resolve, 0); });
}

let restore: (() => void) | null = null;

afterEach(() => {
  restore?.();
  restore = null;
  (globalThis as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = RealXhr;
  vi.restoreAllMocks();
});

describe('isFreeAiEmbedChatUrl', () => {
  it('matches only the widget chat endpoint for our handle', () => {
    expect(isFreeAiEmbedChatUrl('https://free.ai/api/v1/myai/creativemindskh/embed-chat/')).toBe(true);
    expect(isFreeAiEmbedChatUrl('https://free.ai/api/v1/myai/someoneelse/embed-chat/')).toBe(false);
    expect(isFreeAiEmbedChatUrl('https://free.ai/embed.js')).toBe(false);
    expect(isFreeAiEmbedChatUrl('https://example.com/api/v1/myai/creativemindskh/embed-chat/')).toBe(false);
    expect(isFreeAiEmbedChatUrl('not a url')).toBe(false);
  });
});

describe('installFreeAiXhrProxy', () => {
  it('rewrites widget calls to the proxy and attaches the bearer token', async () => {
    useFakeXhr();
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok-123' });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('POST', 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/', true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send('{"message":"hi"}');
    await flushSends();

    expect(xhr.url).toBe(FREEAI_PROXY_URL);
    expect(xhr.url).toContain('cloudfunctions.net/freeAiChat');
    expect(xhr.headers.Authorization).toBe('Bearer tok-123');
    expect(xhr.headers['Content-Type']).toBe('application/json');
    expect(xhr.body).toBe('{"message":"hi"}');
  });

  it('leaves unrelated requests untouched and synchronous', async () => {
    useFakeXhr();
    const getIdToken = vi.fn(async () => 'tok-123');
    restore = installFreeAiXhrProxy({ getIdToken });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('GET', 'https://example.com/data.json', true);
    xhr.send();
    // Untouched requests send immediately, before any await.
    expect(xhr.body).toBeUndefined();
    expect(xhr.url).toBe('https://example.com/data.json');
    expect(getIdToken).not.toHaveBeenCalled();
  });

  it('fails closed: no token still goes to the proxy, never direct to free.ai', async () => {
    useFakeXhr();
    restore = installFreeAiXhrProxy({ getIdToken: async () => null });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('POST', 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/', true);
    xhr.send('{"message":"hi"}');
    await flushSends();

    expect(xhr.url).toBe(FREEAI_PROXY_URL);
    expect(xhr.headers.Authorization).toBeUndefined();
  });

  it('fires onDailyLimit only on the marked 429 response', async () => {
    useFakeXhr();
    const onDailyLimit = vi.fn();
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok', onDailyLimit });

    const limited = new XMLHttpRequest() as unknown as FakeXhr;
    limited.open('POST', 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/', true);
    limited.send('{}');
    await flushSends();
    limited.finish(429, { 'x-cmc-daily-limit': '1' });
    expect(onDailyLimit).toHaveBeenCalledTimes(1);

    const ok = new XMLHttpRequest() as unknown as FakeXhr;
    ok.open('POST', 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/', true);
    ok.send('{}');
    await flushSends();
    ok.finish(200);
    ok.finish(429); // unmarked 429 (e.g. upstream rate limit) — no pull
    expect(onDailyLimit).toHaveBeenCalledTimes(1);
  });

  it('uninstall restores the original prototypes', () => {
    useFakeXhr();
    const originalOpen = FakeXhr.prototype.open;
    const originalSend = FakeXhr.prototype.send;
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok' });
    expect(XMLHttpRequest.prototype.open).not.toBe(originalOpen);

    restore();
    restore = null;
    expect(XMLHttpRequest.prototype.open).toBe(originalOpen);
    expect(XMLHttpRequest.prototype.send).toBe(originalSend);
  });
});
