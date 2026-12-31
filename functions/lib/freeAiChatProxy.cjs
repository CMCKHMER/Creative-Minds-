'use strict';

// Free.ai Ask AI proxy — pure logic (no firebase-admin imports, so it is
// unit-testable with `node --test`). The HTTPS handler
// (exports.freeAiChat in functions/index.js) wires this to Firebase
// Auth verification, a Firestore counter transaction, and the free.ai
// embed-chat endpoint.
//
// WHY (owner ask 2026-12-31): the 5/day cap previously lived in the
// browser (localStorage counter in src/lib/freeAiChat.ts) and could be
// reset by clearing site data, using incognito, or making a second
// account. This module is the server-side source of truth: per-account
// daily counts keyed by the verified Firebase uid, counted in a
// Firestore transaction BEFORE forwarding, so page tampering cannot
// spend more than the limit on any device. The client counter remains
// as a UX layer (pulls the widget without a server round-trip) but is
// no longer authoritative.
//
// Keep in sync with the client:
//   - FREEAI_DAILY_LIMIT  <-> src/lib/freeAiChat.ts (5)
//   - OWNER_UIDS          <-> ADMIN_UIDS in src/lib/userProfile.ts
// The freeAiDaily collection is never client-accessible: no rule in
// firestore.rules grants it and the file ends in an explicit
// default-deny wildcard; only the Admin SDK (this proxy) writes it.

const FREEAI_DAILY_LIMIT = 5;
const FREEAI_HANDLE_SLUG = 'creativemindskh';
const FREEAI_ENDPOINT = `https://free.ai/api/v1/myai/${FREEAI_HANDLE_SLUG}/embed-chat/`;
const SITE_ORIGIN = 'https://cmckhmer.github.io';
const OWNER_UIDS = new Set(['5iLvnjzmV8QY7WFZhyTq6PIgcI63']);
const DAILY_LIMIT_DETAIL =
  `You've reached your ${FREEAI_DAILY_LIMIT} questions for today. ` +
  'Please come back tomorrow — your Ask AI resets at midnight (Cambodia time).';

// free.ai throttles the embed endpoint with an undocumented burst limit
// (HTTP 429 {error:'rate_limited'} — the widget's "Too many requests"
// bubble, seen live 2026-12-31). All site traffic now exits via this
// function's IP, so bursts are shared. The handler retries transient
// upstream failures a couple of times (honouring Retry-After) and
// REFUNDS the counted question when free.ai ultimately fails, so a
// busy upstream never burns a member's daily quota.
const UPSTREAM_MAX_ATTEMPTS = 3;
const BUSY_DETAIL =
  'The AI is busy right now. Please wait about a minute and try again — ' +
  'this question was not counted.';

// Phnom Penh calendar day (YYYY-MM-DD). A fixed server zone keeps the
// counter identical across an account's devices and timezones.
function dayKeyInPhnomPenh(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Phnom_Penh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const got = (type) => {
    const part = parts.find((p) => p.type === type);
    return part ? part.value : '';
  };
  return `${got('year')}-${got('month')}-${got('day')}`;
}

function counterDocId(uid, dayKey) {
  return `${uid}_${dayKey}`;
}

function isOwnerUid(uid) {
  return OWNER_UIDS.has(uid);
}

// Pure gate decision for a transaction read of the stored `count`.
// Owners are never counted; members are allowed while count < limit
// and must be incremented by the caller when allowed.
function decideFreeAiChat({ count, isOwner }) {
  if (isOwner) return { allow: true, counted: false, count: 0 };
  const current = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  if (current >= FREEAI_DAILY_LIMIT) {
    return { allow: false, counted: false, count: current };
  }
  return { allow: true, counted: true, count: current };
}

// Validate/sanitise the widget payload before it spends a question or a
// free.ai credit. Returns null when the request must be rejected (the
// caller answers 400 and does not count it).
function sanitizeChatBody(body) {
  if (!body || typeof body !== 'object') return null;
  const message = typeof body.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 4000) return null;
  const rawHistory = Array.isArray(body.history) ? body.history : [];
  const history = [];
  for (const turn of rawHistory.slice(-12)) {
    if (!turn || typeof turn !== 'object') continue;
    const role = turn.role === 'user' || turn.role === 'assistant' ? turn.role : null;
    const content = typeof turn.content === 'string' ? turn.content.slice(0, 4000) : '';
    if (role && content) history.push({ role, content });
  }
  return { message, history };
}

// Headers for the server-to-server call, in two free.ai modes:
//
// 1) API-key mode (preferred, SW v214): the handle page documents a
//    programmatic owner-pays mode — POST the same embed-chat endpoint
//    with `Authorization: Bearer <handle API key>` ("same dispatch the
//    embed widget uses"). The key identifies the OWNER, so no browser
//    Origin/Referer is presented. The key lives server-side only
//    (Firestore function_config/freeai.apiKey via the Admin SDK, or
//    the FREEAI_API_KEY env var) and is attached by the handler after
//    Firebase verification + the server count, so it never reaches a
//    browser. This mode exists because the unauthenticated modes kept
//    failing live: server-to-server no-key calls get persistently
//    429-throttled from cloud egress (v209–v212, both regions), and
//    the v213 browser-direct call was also rejected after deploy.
//
// 2) Browser-widget fallback (no key configured): present the site's
//    Origin/Referer plus browser-like headers, exactly as v209–v212.
function upstreamHeaders(apiKey) {
  const key = typeof apiKey === 'string' ? apiKey.trim() : '';
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'Accept-Language': 'en-US,en;q=0.9',
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 ' +
      '(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  };
  if (key) {
    headers.Authorization = `Bearer ${key}`;
    return headers;
  }
  headers.Origin = SITE_ORIGIN;
  headers.Referer = `${SITE_ORIGIN}/`;
  return headers;
}

// Parse a Retry-After header (delta-seconds or HTTP-date) into seconds
// from `nowMs`; null when absent/unparseable.
function parseRetryAfterSeconds(value, nowMs = Date.now()) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^\d+$/.test(trimmed)) return Number.parseInt(trimmed, 10);
  const at = Date.parse(trimmed);
  if (Number.isFinite(at)) return Math.max(0, Math.ceil((at - nowMs) / 1000));
  return null;
}

function isRetryableUpstreamStatus(status) {
  return status === 429 || status === 502 || status === 503 || status === 504;
}

// Wait before retry `attempt` (0 = first retry). free.ai's throttle
// window is per-minute scale (live evidence 2026-12-31: sub-second
// retries all returned 429 and the user still got the busy bubble),
// so waits must span tens of seconds: honour Retry-After (capped
// 30s), else back off 6s, 12s, capped at 20s. The handler's 120s
// timeout budgets this comfortably (3 × 15s fetch + waits).
function upstreamRetryDelayMs({ attempt, retryAfterSeconds }) {
  const safeAttempt = Number.isFinite(attempt) && attempt > 0 ? Math.floor(attempt) : 0;
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds >= 0) {
    return Math.min(Math.floor(retryAfterSeconds) * 1000, 30000);
  }
  return Math.min(6000 * 2 ** safeAttempt, 20000);
}

// Counter value after refunding one counted-but-unanswered question.
function refundedCount(count) {
  const current = Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
  return Math.max(0, current - 1);
}

module.exports = {
  FREEAI_DAILY_LIMIT,
  FREEAI_HANDLE_SLUG,
  FREEAI_ENDPOINT,
  SITE_ORIGIN,
  OWNER_UIDS,
  DAILY_LIMIT_DETAIL,
  UPSTREAM_MAX_ATTEMPTS,
  BUSY_DETAIL,
  dayKeyInPhnomPenh,
  counterDocId,
  isOwnerUid,
  decideFreeAiChat,
  sanitizeChatBody,
  upstreamHeaders,
  parseRetryAfterSeconds,
  isRetryableUpstreamStatus,
  upstreamRetryDelayMs,
  refundedCount,
};
