// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FreeAiChatGate } from './FreeAiChatGate';
import { FREEAI_DAILY_LIMIT, FREEAI_SCRIPT_ID, readFreeAiCount } from '../lib/freeAiChat';

let container: HTMLDivElement;
let root: Root;

function renderGate(props: { uid: string | null; entitled: boolean }) {
  act(() => {
    root.render(<FreeAiChatGate {...props} />);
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
