// Free.ai widget → server proxy routing (tamper-proof daily cap).
//
// The third-party embed widget POSTs visitor messages straight from the
// browser to https://free.ai/api/v1/myai/<handle>/embed-chat/, which made
// the 5/day cap purely cosmetic (a browser counter anyone could reset).
// installFreeAiXhrProxy() patches XMLHttpRequest so those calls go to
// our freeAiChat Cloud Function instead — with the signed-in user's
// Firebase ID token attached — where the per-account daily count is
// enforced in Firestore (functions/lib/freeAiChatProxy.cjs) before
// anything reaches free.ai. Everything else on the page keeps using
// the original XHR untouched, and uninstall() restores the prototypes
// exactly. Fail-closed by design: if no token can be obtained the
// request still goes to the proxy (which answers 401 with a friendly
// message) — it never falls back to calling free.ai directly.
//
// The widget hides/shows its bubble via style.display and binds its
// click handler to the button element, so swapping children (theme)
// and rewriting XHR destinations (here) don't disturb its behaviour.
// Its response handling reads readyState/status/responseText, all of
// which the proxied XHR provides identically.
//
// SW v214: back to this counted-proxy routing (the v213
// reserve-then-direct experiment was also rejected by free.ai live).
// The function now forwards with the handle's API key (free.ai's
// documented programmatic owner-pays mode, kept server-side only in
// functions/index.js) instead of the unauthenticated browser mode.

import { FIREBASE_PROJECT_ID } from './firebaseAuth';
import { FREEAI_HANDLE } from './freeAiChat';

// asia-southeast1 (Singapore) matches the function's region since
// SW v212: fresh egress IP pool + closer to Cambodia (the us-central1
// egress was persistently burst-throttled by free.ai, 2026-12-31).
export const FREEAI_PROXY_URL =
  `https://asia-southeast1-${FIREBASE_PROJECT_ID}.cloudfunctions.net/freeAiChat`;

/** Response header the proxy sets only on its daily-limit 429. */
export const FREEAI_DAILY_LIMIT_HEADER = 'x-cmc-daily-limit';

export interface FreeAiXhrProxyOptions {
  /** Fresh Firebase ID token for the signed-in user (null when unavailable). */
  getIdToken: () => Promise<string | null>;
  /** Fired when the server answers 429 + x-cmc-daily-limit (cap spent). */
  onDailyLimit?: () => void;
  /** Override for tests; defaults to FREEAI_PROXY_URL. */
  proxyUrl?: string;
}

/** True for the widget's own chat endpoint (the only call we rewrite). */
export function isFreeAiEmbedChatUrl(url: string): boolean {
  try {
    const base = typeof window === 'undefined'
      ? 'https://cmckhmer.github.io/'
      : window.location.href;
    const parsed = new URL(url, base);
    const slug = FREEAI_HANDLE.replace(/^@/, '').toLowerCase();
    return parsed.hostname === 'free.ai'
      && parsed.pathname === `/api/v1/myai/${slug}/embed-chat/`;
  } catch {
    return false;
  }
}

type XhrOpenLoose = (
  this: XMLHttpRequest,
  method: string,
  url: string | URL,
  async?: boolean,
  username?: string | null,
  password?: string | null,
) => void;
type XhrSendLoose = (this: XMLHttpRequest, body?: unknown) => void;
type XhrSetHeaderLoose = (this: XMLHttpRequest, name: string, value: string) => void;

let activeRestore: (() => void) | null = null;

/**
 * Route the widget's embed-chat XHRs through the proxy. Single-install:
 * calling again while installed returns the same uninstall function.
 */
export function installFreeAiXhrProxy(options: FreeAiXhrProxyOptions): () => void {
  if (activeRestore) return activeRestore;

  const proxyUrl = options.proxyUrl ?? FREEAI_PROXY_URL;
  const originalOpen = XMLHttpRequest.prototype.open as XhrOpenLoose;
  const originalSend = XMLHttpRequest.prototype.send as XhrSendLoose;
  const originalSetRequestHeader =
    XMLHttpRequest.prototype.setRequestHeader as XhrSetHeaderLoose;
  const proxiedRequests = new WeakSet<XMLHttpRequest>();

  function patchedOpen(
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ): void {
    let target: string | URL = url;
    if (isFreeAiEmbedChatUrl(String(url))) {
      proxiedRequests.add(this);
      target = proxyUrl;
    }
    originalOpen.call(this, method, target, async, username, password);
  }

  function patchedSend(this: XMLHttpRequest, body?: unknown): void {
    if (!proxiedRequests.has(this)) {
      originalSend.call(this, body);
      return;
    }
    proxiedRequests.delete(this);
    // The token fetch is async; the widget registered its handlers
    // before send() and shows a typing indicator meanwhile, so a
    // microtask delay before the real send is invisible.
    void sendViaProxy(this, body);
  }

  async function sendViaProxy(xhr: XMLHttpRequest, body?: unknown): Promise<void> {
    let token: string | null;
    try {
      token = await options.getIdToken();
    } catch {
      token = null;
    }
    try {
      if (token) {
        originalSetRequestHeader.call(xhr, 'Authorization', `Bearer ${token}`);
      }
    } catch {
      // Headers already sent (should not happen) — send unauthenticated
      // and let the proxy answer 401 with a friendly message.
    }
    if (options.onDailyLimit) {
      xhr.addEventListener('load', () => {
        try {
          if (xhr.status === 429
            && xhr.getResponseHeader(FREEAI_DAILY_LIMIT_HEADER) === '1') {
            options.onDailyLimit?.();
          }
        } catch {
          // Response already gone — the error bubble still shows.
        }
      });
    }
    originalSend.call(xhr, body);
  }

  XMLHttpRequest.prototype.open = patchedOpen as typeof XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.send = patchedSend as typeof XMLHttpRequest.prototype.send;

  let restored = false;
  const restore = (): void => {
    if (restored) return;
    restored = true;
    if (XMLHttpRequest.prototype.open === (patchedOpen as unknown)) {
      XMLHttpRequest.prototype.open = originalOpen as typeof XMLHttpRequest.prototype.open;
    }
    if (XMLHttpRequest.prototype.send === (patchedSend as unknown)) {
      XMLHttpRequest.prototype.send = originalSend as typeof XMLHttpRequest.prototype.send;
    }
    if (activeRestore === restore) activeRestore = null;
  };
  activeRestore = restore;
  return restore;
}
