'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  FREEAI_DAILY_LIMIT,
  FREEAI_ENDPOINT,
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
} = require('./freeAiChatProxy.cjs');

test('server daily limit mirrors the client constant (5)', () => {
  assert.equal(FREEAI_DAILY_LIMIT, 5);
  assert.match(DAILY_LIMIT_DETAIL, /5 questions for today/);
});

test('day key follows Phnom Penh midnight (UTC+7)', () => {
  // 16:30Z = 23:30 same day in Phnom Penh; 17:30Z = 00:30 next day.
  assert.equal(dayKeyInPhnomPenh(new Date('2026-12-31T16:30:00Z')), '2026-12-31');
  assert.equal(dayKeyInPhnomPenh(new Date('2026-12-31T17:30:00Z')), '2027-01-01');
});

test('counter doc id keys by uid and day (shared across devices)', () => {
  assert.equal(counterDocId('abc123', '2026-12-31'), 'abc123_2026-12-31');
});

test('owner uid is recognised and never counted', () => {
  assert.equal(isOwnerUid('5iLvnjzmV8QY7WFZhyTq6PIgcI63'), true);
  assert.equal(isOwnerUid('some-student'), false);
  assert.deepEqual(decideFreeAiChat({ count: 99, isOwner: true }), {
    allow: true,
    counted: false,
    count: 0,
  });
});

test('members are allowed below the limit and denied at it', () => {
  assert.deepEqual(decideFreeAiChat({ count: 0, isOwner: false }), {
    allow: true,
    counted: true,
    count: 0,
  });
  assert.deepEqual(decideFreeAiChat({ count: 4, isOwner: false }), {
    allow: true,
    counted: true,
    count: 4,
  });
  assert.deepEqual(decideFreeAiChat({ count: 5, isOwner: false }), {
    allow: false,
    counted: false,
    count: 5,
  });
  assert.equal(decideFreeAiChat({ count: 12, isOwner: false }).allow, false);
});

test('garbage counts fall back to zero', () => {
  for (const count of [undefined, null, NaN, -3, 'x']) {
    assert.deepEqual(decideFreeAiChat({ count, isOwner: false }), {
      allow: true,
      counted: true,
      count: 0,
    });
  }
});

test('sanitizeChatBody trims and validates the message', () => {
  assert.deepEqual(sanitizeChatBody({ message: '  hello  ' }), {
    message: 'hello',
    history: [],
  });
  assert.equal(sanitizeChatBody(null), null);
  assert.equal(sanitizeChatBody('hello'), null);
  assert.equal(sanitizeChatBody({}), null);
  assert.equal(sanitizeChatBody({ message: '   ' }), null);
  assert.equal(sanitizeChatBody({ message: 42 }), null);
  assert.equal(sanitizeChatBody({ message: 'x'.repeat(4001) }), null);
  assert.equal(sanitizeChatBody({ message: 'x'.repeat(4000) }).message.length, 4000);
});

test('sanitizeChatBody sanitises history and keeps the last 12 turns', () => {
  const history = Array.from({ length: 15 }, (_, i) => ({
    role: i % 2 ? 'assistant' : 'user',
    content: `turn ${i}`,
  }));
  history.push({ role: 'system', content: 'drop me' }, { role: 'user', content: 7 }, null);
  const out = sanitizeChatBody({ message: 'hi', history });
  // slice(-12) applies to the raw array first (as the widget does when
  // sending), so the 3 invalid tail entries displace turns 0-5.
  assert.equal(out.history.length, 9);
  assert.equal(out.history[0].content, 'turn 6');
  assert.equal(out.history[8].content, 'turn 14');
  assert.ok(out.history.every((t) => t.role === 'user' || t.role === 'assistant'));
});

test('upstream call targets the owner handle with the site origin', () => {
  assert.equal(FREEAI_ENDPOINT, 'https://free.ai/api/v1/myai/creativemindskh/embed-chat/');
  const headers = upstreamHeaders();
  assert.equal(headers.Origin, 'https://cmckhmer.github.io');
  assert.equal(headers['Content-Type'], 'application/json');
  assert.equal(headers.Accept, 'application/json');
  assert.match(headers['User-Agent'], /Mozilla\/5\.0/);
  assert.equal(headers.Authorization, undefined);
});

test('upstream call uses the handle API key when one is configured (v214)', () => {
  // Documented programmatic owner-pays mode: Bearer key, no browser
  // Origin/Referer (the key itself identifies the owner).
  const headers = upstreamHeaders('  test-handle-key  ');
  assert.equal(headers.Authorization, 'Bearer test-handle-key');
  assert.equal(headers.Origin, undefined);
  assert.equal(headers.Referer, undefined);
  assert.equal(headers['Content-Type'], 'application/json');
  // Blank/whitespace keys fall back to the browser-widget headers.
  assert.equal(upstreamHeaders('   ').Origin, 'https://cmckhmer.github.io');
  assert.equal(upstreamHeaders(null).Authorization, undefined);
});

test('transient upstream failures are retryable, others are not', () => {
  assert.equal(UPSTREAM_MAX_ATTEMPTS, 3);
  for (const status of [429, 502, 503, 504]) {
    assert.equal(isRetryableUpstreamStatus(status), true, `status ${status}`);
  }
  for (const status of [200, 400, 401, 403, 404, 500]) {
    assert.equal(isRetryableUpstreamStatus(status), false, `status ${status}`);
  }
});

test('parseRetryAfterSeconds handles delta-seconds, dates, and garbage', () => {
  assert.equal(parseRetryAfterSeconds('2'), 2);
  assert.equal(parseRetryAfterSeconds(' 5 '), 5);
  assert.equal(parseRetryAfterSeconds(''), null);
  assert.equal(parseRetryAfterSeconds(null), null);
  assert.equal(parseRetryAfterSeconds(undefined), null);
  assert.equal(parseRetryAfterSeconds('soon'), null);
  const now = Date.parse('2026-12-31T00:00:00Z');
  assert.equal(parseRetryAfterSeconds(new Date(now + 3000).toUTCString(), now), 3);
  assert.equal(parseRetryAfterSeconds(new Date(now - 3000).toUTCString(), now), 0);
});

test('retry delays honour Retry-After (capped) else back off', () => {
  // Per-minute-scale waits (live 429 evidence 2026-12-31): 6s, 12s,
  // capped at 20s; Retry-After honoured up to a 30s cap.
  assert.equal(upstreamRetryDelayMs({ attempt: 0, retryAfterSeconds: null }), 6000);
  assert.equal(upstreamRetryDelayMs({ attempt: 1, retryAfterSeconds: null }), 12000);
  assert.equal(upstreamRetryDelayMs({ attempt: 9, retryAfterSeconds: null }), 20000);
  assert.equal(upstreamRetryDelayMs({ attempt: 0, retryAfterSeconds: 2 }), 2000);
  assert.equal(upstreamRetryDelayMs({ attempt: 0, retryAfterSeconds: 0 }), 0);
  assert.equal(upstreamRetryDelayMs({ attempt: 0, retryAfterSeconds: 60 }), 30000);
});

test('refund never drops the daily count below zero', () => {
  assert.equal(refundedCount(3), 2);
  assert.equal(refundedCount(1), 0);
  assert.equal(refundedCount(0), 0);
  assert.equal(refundedCount(undefined), 0);
  assert.equal(refundedCount(2.9), 1);
  assert.match(BUSY_DETAIL, /not counted/);
});
