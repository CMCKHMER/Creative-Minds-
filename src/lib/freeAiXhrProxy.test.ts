// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  FREEAI_PROXY_URL,
  installFreeAiXhrProxy,
  isFreeAiEmbedChatUrl,
} from './freeAiXhrProxy';

const RealXhr = globalThis.XMLHttpRequest;
const WIDGET_URL = 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/';

class FakeXhr {
  url = '';

  method = '';

  headers: Record<string, string> = {};

  body: unknown = undefined;

  sendCalled = false;

  status = 0;

  readyState = 0;

  responseText = '';

  onreadystatechange: ((this: unknown, ev: Event) => void) | null = null;

  responseHeaders: Record<string, string> = {};

  listeners = new Map<string, Array<() => void>>();

  open(method: string, url: string | URL, _async?: boolean): void {
    void _async;
    this.method = method;
    this.url = String(url);
  }

  setRequestHeader(name: string, value: string): void {
    this.headers[name] = value;
  }

  addEventListener(type: string, fn: () => void): void {
    const existing = this.listeners.get(type) ?? [];
    existing.push(fn);
    this.listeners.set(type, existing);
  }

  dispatchEvent(): boolean {
    for (const fn of this.listeners.get('load') ?? []) fn();
    return true;
  }

  getResponseHeader(name: string): string | null {
    return this.responseHeaders[name.toLowerCase()] ?? null;
  }

  send(body?: unknown): void {
    this.sendCalled = true;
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

interface ProxyReply {
  status: number;
  headers?: Record<string, string>;
}

/** Stub global fetch as the reserve/refund counter; records actions. */
function mockProxyFetch(replyFor: (action: string) => ProxyReply) {
  const actions: string[] = [];
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const parseAction = (body: string): string => {
    try {
      return (JSON.parse(body) as { action?: string }).action ?? '';
    } catch {
      return '';
    }
  };
  const fetchMock = vi.fn(async (url: unknown, init?: RequestInit) => {
    const body = typeof init?.body === 'string' ? init.body : '';
    const action = parseAction(body);
    if (action) actions.push(action);
    calls.push({ url: String(url), init });
    const reply = replyFor(action);
    return {
      ok: reply.status >= 200 && reply.status < 300,
      status: reply.status,
      headers: {
        get: (name: string) => reply.headers?.[name.toLowerCase()] ?? null,
      },
    };
  });
  vi.stubGlobal('fetch', fetchMock);
  return { fetchMock, actions, calls };
}

async function flushSends() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
  await new Promise((resolve) => { setTimeout(resolve, 0); });
  await Promise.resolve();
}

let restore: (() => void) | null = null;

afterEach(() => {
  restore?.();
  restore = null;
  vi.unstubAllGlobals();
  (globalThis as unknown as { XMLHttpRequest: unknown }).XMLHttpRequest = RealXhr;
  vi.restoreAllMocks();
});

describe('isFreeAiEmbedChatUrl', () => {
  it('matches only the widget chat endpoint for our handle', () => {
    expect(isFreeAiEmbedChatUrl(WIDGET_URL)).toBe(true);
    expect(isFreeAiEmbedChatUrl('https://free.ai/api/v1/myai/someoneelse/embed-chat/')).toBe(false);
    expect(isFreeAiEmbedChatUrl('https://free.ai/embed.js')).toBe(false);
    expect(isFreeAiEmbedChatUrl('https://example.com/api/v1/myai/creativemindskh/embed-chat/')).toBe(false);
    expect(isFreeAiEmbedChatUrl('not a url')).toBe(false);
  });
});

describe('installFreeAiXhrProxy (reserve then direct)', () => {
  it('reserves with the bearer token, then sends DIRECT to free.ai unchanged', async () => {
    useFakeXhr();
    const { actions, calls } = mockProxyFetch(() => ({ status: 200 }));
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok-123' });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('POST', WIDGET_URL, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.send('{"message":"hi"}');
    await flushSends();

    expect(actions).toEqual(['reserve']);
    expect(calls[0]?.url).toBe(FREEAI_PROXY_URL);
    const headers = calls[0]?.init?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer tok-123');
    // Direct path: original URL/body, nothing rewritten to the proxy.
    expect(xhr.url).toBe(WIDGET_URL);
    expect(xhr.sendCalled).toBe(true);
    expect(xhr.body).toBe('{"message":"hi"}');
  });

  it('denied reserve answers the XHR synthetically and fires onDailyLimit', async () => {
    useFakeXhr();
    mockProxyFetch(() => ({ status: 429, headers: { 'x-cmc-daily-limit': '1' } }));
    const onDailyLimit = vi.fn();
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok', onDailyLimit });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    const onReadyStateChange = vi.fn();
    xhr.onreadystatechange = onReadyStateChange as typeof xhr.onreadystatechange;
    xhr.open('POST', WIDGET_URL, true);
    xhr.send('{"message":"hi"}');
    await flushSends();

    // Never sent direct; widget sees a complete 429 response instead.
    expect(xhr.sendCalled).toBe(false);
    expect(xhr.status).toBe(429);
    expect(xhr.readyState).toBe(4);
    expect(xhr.responseText).toContain('daily-limit-exceeded');
    expect(xhr.responseText).toContain('5 questions for today');
    expect(onReadyStateChange).toHaveBeenCalled();
    expect(onDailyLimit).toHaveBeenCalledTimes(1);
  });

  it('reserve transport failure fails open to the direct call', async () => {
    useFakeXhr();
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('network down'); }));
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok-123' });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('POST', WIDGET_URL, true);
    xhr.send('{"message":"hi"}');
    await flushSends();

    expect(xhr.sendCalled).toBe(true);
    expect(xhr.url).toBe(WIDGET_URL);
    expect(xhr.body).toBe('{"message":"hi"}');
  });

  it('refunds a failed direct call, and only then', async () => {
    useFakeXhr();
    const { actions } = mockProxyFetch(() => ({ status: 200 }));
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok' });

    const failed = new XMLHttpRequest() as unknown as FakeXhr;
    failed.open('POST', WIDGET_URL, true);
    failed.send('{"message":"hi"}');
    await flushSends();
    expect(actions).toEqual(['reserve']);
    failed.finish(429); // free.ai throttled the direct call
    await flushSends();
    expect(actions).toEqual(['reserve', 'refund']);

    const ok = new XMLHttpRequest() as unknown as FakeXhr;
    ok.open('POST', WIDGET_URL, true);
    ok.send('{"message":"again"}');
    await flushSends();
    ok.finish(200);
    await flushSends();
    // Answered questions are not refunded.
    expect(actions).toEqual(['reserve', 'refund', 'reserve']);
  });

  it('leaves unrelated requests untouched (no reserve call)', async () => {
    useFakeXhr();
    const { fetchMock, actions } = mockProxyFetch(() => ({ status: 200 }));
    restore = installFreeAiXhrProxy({ getIdToken: async () => 'tok-123' });

    const xhr = new XMLHttpRequest() as unknown as FakeXhr;
    xhr.open('GET', 'https://example.com/data.json', true);
    xhr.send();
    await flushSends();

    expect(xhr.sendCalled).toBe(true);
    expect(xhr.url).toBe('https://example.com/data.json');
    expect(actions).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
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
