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

// Headers for the server-to-server call. The free.ai embed endpoint is
// built for browser widgets on the embedding site and rejects requests
// whose Origin is not the site registered by the owner, so the proxy
// presents the site's Origin/Referer. That is safe here because this
// proxy only forwards after Firebase verification + the server count.
function upstreamHeaders() {
  return {
    'Content-Type': 'application/json',
    Origin: SITE_ORIGIN,
    Referer: `${SITE_ORIGIN}/`,
    'User-Agent': 'Mozilla/5.0 (compatible; CreativeMinds-FreeAiProxy/1.0)',
  };
}

module.exports = {
  FREEAI_DAILY_LIMIT,
  FREEAI_HANDLE_SLUG,
  FREEAI_ENDPOINT,
  SITE_ORIGIN,
  OWNER_UIDS,
  DAILY_LIMIT_DETAIL,
  dayKeyInPhnomPenh,
  counterDocId,
  isOwnerUid,
  decideFreeAiChat,
  sanitizeChatBody,
  upstreamHeaders,
};
