// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FreeAiChatGate } from './FreeAiChatGate';
import { FREEAI_DAILY_LIMIT, FREEAI_SCRIPT_ID, readFreeAiCount } from '../lib/freeAiChat';

let container: HTMLDivElement;
let root: Root;

function renderGate(props: {
  uid: string | null;
  entitled: boolean;
  unlimited?: boolean;
  getIdToken?: (() => Promise<string | null>) | null;
}) {
  act(() => {
    root.render(<FreeAiChatGate {...props} />);
  });
}

/** Append a fake widget panel (as embed.js buildPanel creates it). */
function appendFakePanel() {
  const panel = document.createElement('div');
  panel.className = 'freeai-embed freeai-embed-panel';
  const header = document.createElement('div');
  header.className = 'freeai-embed-header';
  const title = document.createElement('div');
  title.className = 'freeai-embed-title';
  title.textContent = '@creativemindskh';
  const sub = document.createElement('div');
  sub.className = 'freeai-embed-sub';
  sub.textContent = 'AI assistant: ask anything';
  header.append(title, sub);
  panel.appendChild(header);
  document.body.appendChild(panel);
  return { title, sub };
}

async function flushMutations() {
  // MutationObserver callbacks are async; flush microtasks.
  await act(async () => {
    await Promise.resolve();
  });
}

async function sendUserMessage() {
  const row = document.createElement('div');
  row.className = 'freeai-msg freeai-msg-user';
  document.body.appendChild(row);
  // MutationObserver callbacks are async; flush microtasks.
  await act(async () => {
    await Promise.resolve();
  });
}

beforeEach(() => {
  localStorage.clear();
  document.body.innerHTML = '';
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  document.body.querySelectorAll(`#${FREEAI_SCRIPT_ID}`).forEach((el) => el.remove());
  document.querySelectorAll('#cmc-freeai-theme').forEach((el) => el.remove());
  vi.useRealTimers();
});

describe('FreeAiChatGate', () => {
  it('injects the widget script only for entitled signed-in accounts', () => {
    renderGate({ uid: null, entitled: false });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).toBeNull();

    renderGate({ uid: 'pro-1', entitled: false });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).toBeNull();

    renderGate({ uid: 'pro-1', entitled: true });
    const script = document.getElementById(FREEAI_SCRIPT_ID);
    expect(script?.getAttribute('src')).toContain('free.ai/embed.js');
    expect(script?.getAttribute('data-handle')).toBe('@creativemindskh');
  });

  it('injects the CMC theme stylesheet for entitled accounts', () => {
    renderGate({ uid: 'pro-1', entitled: true });
    const theme = document.getElementById('cmc-freeai-theme');
    expect(theme).not.toBeNull();
    // Site violet→cyan palette overrides the widget's green defaults.
    expect(theme?.textContent).toContain('.freeai-embed-bubble');
    expect(theme?.textContent).toContain('#7c3aed');
    expect(theme?.textContent).toContain('html.light');
    // Lifted clear of the bottom ticker/sub-page dock, panel aligned.
    expect(theme?.textContent).toContain('bottom:calc(112px + env(safe-area-inset-bottom,0px))');
    // Running gleam sweep + panning gradient on the launcher.
    expect(theme?.textContent).toContain('cmc-freeai-gleam');
    expect(theme?.textContent).toContain('@keyframes cmc-freeai-gradient');
    expect(theme?.textContent).toContain('prefers-reduced-motion');
  });

  it('replaces the bubble emoji with a branded sparkles Ask AI pill', async () => {
    renderGate({ uid: 'pro-1', entitled: true });
    const bubble = document.createElement('button');
    bubble.className = 'freeai-embed-bubble';
    bubble.textContent = '💬';
    document.body.appendChild(bubble);
    await flushMutations();

    expect(bubble.dataset.cmcBranded).toBe('true');
    expect(bubble.querySelector('svg')).not.toBeNull();
    expect(bubble.querySelector('.cmc-freeai-label')?.textContent).toBe('Ask AI');
    expect(bubble.textContent).not.toContain('💬');
    expect(bubble.getAttribute('aria-label')).toContain('Ask AI');
  });

  it('retitles the panel as Creative Minds AI (private wording for the owner)', async () => {
    renderGate({ uid: 'owner-1', entitled: true, unlimited: true });
    const { title, sub } = appendFakePanel();
    await flushMutations();

    expect(title.textContent).toBe('✦ Creative Minds AI');
    expect(sub.textContent).toBe('Your private AI — ask anything');
  });

  it('member panel shows the daily question limit', async () => {
    renderGate({ uid: 'member-1', entitled: true });
    const { title, sub } = appendFakePanel();
    await flushMutations();

    expect(title.textContent).toBe('✦ Creative Minds AI');
    expect(sub.textContent).toBe(`AI assistant · ${FREEAI_DAILY_LIMIT} questions/day`);
  });

  it('owner tier is private and unlimited: never counted, never pulled at the cap', async () => {
    vi.useFakeTimers();
    renderGate({ uid: 'owner-1', entitled: true, unlimited: true });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).not.toBeNull();

    for (let i = 0; i < FREEAI_DAILY_LIMIT + 3; i++) {
      await sendUserMessage();
    }
    expect(readFreeAiCount('owner-1')).toBe(0);

    await act(async () => {
      vi.advanceTimersByTime(10000);
    });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).not.toBeNull();
  });

  it('installs the XHR proxy when a token getter is supplied and restores XHR on cleanup', () => {
    const originalOpen = XMLHttpRequest.prototype.open;
    const getIdToken = vi.fn(async () => 'tok-123');

    renderGate({ uid: 'member-1', entitled: true, getIdToken });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).not.toBeNull();
    expect(XMLHttpRequest.prototype.open).not.toBe(originalOpen);

    // Losing the account runs the effect cleanup (restore + teardown).
    renderGate({ uid: null, entitled: false });
    expect(XMLHttpRequest.prototype.open).toBe(originalOpen);
  });

  it('counts widget user messages and pulls the widget at the daily cap', async () => {
    vi.useFakeTimers();
    renderGate({ uid: 'pro-1', entitled: true });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).not.toBeNull();

    for (let i = 0; i < FREEAI_DAILY_LIMIT; i++) {
      await sendUserMessage();
    }
    expect(readFreeAiCount('pro-1')).toBe(FREEAI_DAILY_LIMIT);

    // Grace period lets the last reply land before removal.
    await act(async () => {
      vi.advanceTimersByTime(6000);
    });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).toBeNull();
  });

  it('does not inject when the daily cap is already spent', () => {
    const storage = localStorage;
    const day = new Date();
    const key = `cmc-freeai-count:pro-1:${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    storage.setItem(key, String(FREEAI_DAILY_LIMIT));

    renderGate({ uid: 'pro-1', entitled: true });
    expect(document.getElementById(FREEAI_SCRIPT_ID)).toBeNull();
  });
});
