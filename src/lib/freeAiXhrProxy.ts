// Free.ai widget → server reservation, then DIRECT call (SW v213).
//
// Why not proxy the chat server-to-server (v209–v212)? free.ai
// persistently 429-throttles datacenter egress — every proxied attempt
// failed from both us-central1 and asia-southeast1 (owner screenshots
// 2026-12-31) — while the same AI answers fine from a normal browser
// (free.ai's own site). So the flow is now a reservation:
//
//   1. The widget's embed-chat XHR is intercepted at send().
//   2. We ask the freeAiChat Cloud Function to RESERVE one question
//      (Firebase ID token verified; per-uid/day count in Firestore —
//      clearing storage/incognito or extra accounts/devices cannot
//      reset it). Owner uid is exempt server-side.
//   3. Allowed → the ORIGINAL request goes direct to free.ai from
//      the user's browser via the untouched XHR (URL never rewritten).
//      A failed direct call (429/5xx/network) triggers a best-effort
//      REFUND action so quota is only spent on answered questions.
//   4. Denied (server 429 + x-cmc-daily-limit) → the XHR is answered
//      synthetically with the same shape the widget renders, and
//      onDailyLimit lets the gate pull the widget after a grace.
//
// Reserve transport failure (function unreachable) fails OPEN to the
// direct call — explicit server denials are still enforced, and the
// gate's browser counter remains as a backstop. Residual: a user who
// deliberately crafts widget-bypassing requests in devtools skips the
// reservation entirely; stopping that would need free.ai-side secrets
// (server API-key mode), which the embed endpoint does not offer.
//
// The widget binds handlers via onreadystatechange/onerror and reads
// readyState/status/responseText, so the synthetic 429 response is
// delivered by defining those properties on the XHR and firing the
// handlers — identical rendering path to a real server 429.

import { FIREBASE_PROJECT_ID } from './firebaseAuth';
import { FREEAI_DAILY_LIMIT, FREEAI_HANDLE } from './freeAiChat';

// asia-southeast1 (Singapore) matches the function's region: closer
// to Cambodia for the reserve/refund round-trips.
export const FREEAI_PROXY_URL =
  `https://asia-southeast1-${FIREBASE_PROJECT_ID}.cloudfunctions.net/freeAiChat`;

/** Response header the proxy sets only on its daily-limit 429. */
export const FREEAI_DAILY_LIMIT_HEADER = 'x-cmc-daily-limit';

export interface FreeAiXhrProxyOptions {
  /** Fresh Firebase ID token for the signed-in user (null when unavailable). */
  getIdToken: () => Promise<string | null>;
  /** Fired when the server denies a reservation (daily cap spent). */
  onDailyLimit?: () => void;
  /** Override for tests; defaults to FREEAI_PROXY_URL. */
  proxyUrl?: string;
}

/** True for the widget's own chat endpoint (the only call we intercept). */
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

let activeRestore: (() => void) | null = null;

/**
 * Reserve-then-send interception for the widget's embed-chat XHRs.
 * Single-install: calling again while installed returns the same
 * uninstall function. Restores both prototypes exactly on uninstall.
 */
export function installFreeAiXhrProxy(options: FreeAiXhrProxyOptions): () => void {
  if (activeRestore) return activeRestore;

  const proxyUrl = options.proxyUrl ?? FREEAI_PROXY_URL;
  const originalOpen = XMLHttpRequest.prototype.open as XhrOpenLoose;
  const originalSend = XMLHttpRequest.prototype.send as XhrSendLoose;
  const interceptedRequests = new WeakSet<XMLHttpRequest>();

  function patchedOpen(
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ): void {
    if (isFreeAiEmbedChatUrl(String(url))) {
      interceptedRequests.add(this);
    }
    originalOpen.call(this, method, url, async, username, password);
  }

  function patchedSend(this: XMLHttpRequest, body?: unknown): void {
    if (!interceptedRequests.has(this)) {
      originalSend.call(this, body);
      return;
    }
    interceptedRequests.delete(this);
    // Reserve first (async); the widget shows its typing indicator
    // meanwhile, so the delay before the real send is invisible.
    void sendViaReservation(this, body);
  }

  async function sendViaReservation(xhr: XMLHttpRequest, body?: unknown): Promise<void> {
    const verdict = await reserveQuestion();
    if (verdict === 'denied') {
      mockDailyLimitResponse(xhr);
      options.onDailyLimit?.();
      return;
    }
    // Only refund what was actually counted (allowed reservations);
    // fail-open sends (reserve unreachable) never counted anything.
    if (verdict === 'allowed') attachRefundWatcher(xhr);
    originalSend.call(xhr, body);
  }

  async function postProxyAction(
    action: 'reserve' | 'refund',
  ): Promise<{ status: number; dailyLimit: boolean }> {
    let token: string | null;
    try {
      token = await options.getIdToken();
    } catch {
      token = null;
    }
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(proxyUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify({ action }),
    });
    return {
      status: res.status,
      dailyLimit: res.status === 429 && res.headers.get(FREEAI_DAILY_LIMIT_HEADER) === '1',
    };
  }

  async function reserveQuestion(): Promise<'allowed' | 'denied' | 'unavailable'> {
    try {
      const result = await postProxyAction('reserve');
      if (result.status >= 200 && result.status < 300) return 'allowed';
      if (result.dailyLimit) return 'denied';
      return 'unavailable';
    } catch {
      return 'unavailable';
    }
  }

  function attachRefundWatcher(xhr: XMLHttpRequest): void {
    let refunded = false;
    const refundOnce = (): void => {
      if (refunded) return;
      refunded = true;
      void postProxyAction('refund').catch(() => {
        // Best effort: a lost refund only costs the user one question.
      });
    };
    xhr.addEventListener('load', () => {
      if (xhr.status < 200 || xhr.status >= 300) refundOnce();
    });
    xhr.addEventListener('error', refundOnce);
    xhr.addEventListener('abort', refundOnce);
  }

  function mockDailyLimitResponse(xhr: XMLHttpRequest): void {
    try {
      Object.defineProperty(xhr, 'readyState', { configurable: true, value: 4 });
      Object.defineProperty(xhr, 'status', { configurable: true, value: 429 });
      Object.defineProperty(xhr, 'responseText', {
        configurable: true,
        value: JSON.stringify({
          error: 'daily-limit-exceeded',
          detail:
            `You've reached your ${FREEAI_DAILY_LIMIT} questions for today. ` +
            'Please come back tomorrow — your Ask AI resets at midnight (Cambodia time).',
        }),
      });
    } catch {
      return;
    }
    try {
      xhr.dispatchEvent(new Event('load'));
    } catch {
      // Listener errors must not stop the widget's own handler below.
    }
    try {
      xhr.onreadystatechange?.call(xhr, new Event('readystatechange'));
    } catch {
      // The error bubble is best-effort; the gate pulls the widget anyway.
    }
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
