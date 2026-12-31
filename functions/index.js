'use strict';

// Creative Minds Cambodia — Blaze-plan server ticker rollup.
//
// WHAT THIS DOES
//   rollupTicker runs every 5 minutes, performs the same three queries the
//   homepage ticker used to run in EVERY visitor's browser (week-window
//   fetch + two exact count() aggregations), and writes ONE pre-aggregated
//   document to Firestore at ticker_stats/latest.
//
// WHY IT EXISTS
//   Per-poll client cost drops from ~2 + docs-in-week reads to exactly ONE
//   read (the ticker_stats/latest GET), and the heavy queries run once per
//   5 minutes server-side instead of once per visitor tab per poll. That
//   keeps the site inside the free Firestore allowances even with many open
//   tabs, and makes the 429 quota outages that plagued the ticker
//   structurally impossible to reintroduce.
//
// COST (why this stays at $0 on Blaze)
//   - 288 runs/day × (≤1000 week docs + 2 count() aggregations + 1 write).
//     At the school's current volume (~40 docs total) that is a few hundred
//     reads + ~290 writes per day — orders of magnitude below the free
//     50K reads/day and 20K writes/day that still apply on Blaze.
//   - Cloud Functions free tier: 2M invocations/mo — 8,640 used.
//   - The client treats the doc as stale after 20 minutes and falls back to
//     its own queries, so a broken/paused function degrades gracefully and
//     the ticker never breaks.
//
// DEPLOY
//   firebase deploy --only functions,firestore:rules
//   (firestore.rules grants public READ on ticker_stats; writes stay
//   server-only — the Admin SDK used here bypasses security rules.)

const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { onDocumentCreated } = require('firebase-functions/v2/firestore');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { isEligibleLegacyAccount } = require('./lib/legacyAccountAccess.cjs');
const { rewardForVerifiedCompletion, validWalletBalance } = require('./lib/starDust.cjs');
const { computeTickerStats, weekStartMs } = require('./lib/aggregate.cjs');
const {
  KID11_HOMEWORK_SLUGS,
  buildHomeworkExports,
  parseHomeworkRow,
} = require('./lib/homeworkExport.cjs');
const {
  DEFAULT_DRIVE_FOLDER_ID,
  normaliseWeeklySubmission,
  hasVerifiedStudentEmail,
  getDriveAccessToken,
  uploadWeeklyToDrive,
} = require('./lib/writeCraftSubmission.cjs');
const {
  normaliseEmail,
  isQualifiedInviteOwner,
  hashInviteToken,
  newInviteToken,
  normaliseInviteMode,
  findAllowedInvite,
} = require('./lib/writeCraftInvite.cjs');
const {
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
} = require('./lib/freeAiChatProxy.cjs');

initializeApp();
const db = getFirestore();
const googleDriveOAuth = defineSecret('GOOGLE_DRIVE_OAUTH');
const WRITE_CRAFT_INVITE_COLLECTION = 'writecraft_invites';

async function verifiedWriteCraftCaller(req) {
  const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
  if (!match) return { status: 401, error: 'unauthenticated' };
  let decoded;
  try {
    decoded = await getAuth().verifyIdToken(match[1], true);
  } catch {
    return { status: 401, error: 'unauthenticated' };
  }
  if (!hasVerifiedStudentEmail(decoded)) {
    return { status: 403, error: 'email-verification-required' };
  }
  return { decoded };
}

function sendWriteCraftCallerError(res, result) {
  res.status(result.status).json({ ok: false, error: result.error });
}

async function allowedWriteCraftInvite(token, caller) {
  return findAllowedInvite({
    token,
    caller,
    loadInvite: async (hash) => {
      const snapshot = await db.collection(WRITE_CRAFT_INVITE_COLLECTION).doc(hash).get();
      return snapshot.exists ? snapshot.data() : null;
    },
  });
}

function writeCraftInviteError(res, error, fallbackStatus = 503) {
  if (error?.code === 'invite-invalid') {
    res.status(403).json({ ok: false, error: 'invite-invalid' });
    return;
  }
  // Never log the raw invite token, student writing, or Google response bodies.
  console.warn('[writecraft-invite] request failed:', error?.code || 'unknown');
  res.status(fallbackStatus).json({ ok: false, error: 'invite-unavailable' });
}

// Student-owned weekly writing is uploaded only after a verified CMC token.
// The teacher-owned OAuth secret is used when configured; ADC remains available
// for a shared-drive deployment. A My Drive folder link alone grants no access.
exports.submitWriteCraftWeekly = onRequest(
  { region: 'us-central1', cors: true, maxInstances: 10, secrets: [googleDriveOAuth] },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'method-not-allowed' });
      return;
    }
    const auth = await verifiedWriteCraftCaller(req);
    if (!auth.decoded) {
      sendWriteCraftCallerError(res, auth);
      return;
    }
    const decoded = auth.decoded;
    // Never trust a browser-written verification flag. Accept the standard
    // Firebase claim or the same server-minted legacy claim as CMC_GATE.

    const validation = normaliseWeeklySubmission(req.body);
    const rawSubmissionId = String(req.body?.submissionId || '').trim();
    const submissionId = rawSubmissionId.slice(0, 100);
    if (!validation.ok || !submissionId || rawSubmissionId.length > 100) {
      res.status(400).json({ ok: false, error: 'invalid-submission', fields: validation.errors });
      return;
    }

    const inviteToken = String(req.body?.inviteToken || '').trim();
    if (!inviteToken) {
      res.status(403).json({ ok: false, error: 'invite-required' });
      return;
    }
    let invite;
    try {
      invite = await allowedWriteCraftInvite(inviteToken, decoded);
    } catch (error) {
      writeCraftInviteError(res, error, 503);
      return;
    }
    if (!invite) {
      res.status(403).json({ ok: false, error: 'invite-required' });
      return;
    }

    try {
      const accessToken = await getDriveAccessToken();
      const file = await uploadWeeklyToDrive({ input: validation.value, submissionId, accessToken });
      res.status(200).json({ ok: true, file });
    } catch (error) {
      // Do not log student text or return Google response bodies to the browser.
      console.warn('[writecraft-weekly] Drive upload failed:', error?.code || error?.status || 'unknown');
      res.status(503).json({
        ok: false,
        error: 'drive-unavailable',
        message: 'The writing is saved on this device, but Drive is unavailable. Download the plain text and give it to your teacher.',
      });
    }
  },
);

// Qualified teachers/admins create either a unique link for one student CMC
// email (mode 'student', the default) or one class link tied to their own
// teacher account (mode 'class'): any verified CMC student who opens that
// link may save writing into this teacher's Drive folder, and no other path
// to upload exists. The raw token is returned only to that authorized caller;
// Firestore stores only its hash, and the default-deny rules keep the
// collection private.
exports.createWriteCraftInvite = onRequest(
  { region: 'us-central1', cors: true, maxInstances: 5 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'method-not-allowed' });
      return;
    }
    const auth = await verifiedWriteCraftCaller(req);
    if (!auth.decoded) {
      sendWriteCraftCallerError(res, auth);
      return;
    }
    const caller = auth.decoded;
    if (!isQualifiedInviteOwner(caller)) {
      res.status(403).json({ ok: false, error: 'permission-denied' });
      return;
    }
    const mode = normaliseInviteMode(req.body?.mode);
    const studentEmail = mode === 'class' ? '' : normaliseEmail(req.body?.studentEmail);
    if (mode !== 'class' && !studentEmail) {
      res.status(400).json({ ok: false, error: 'invalid-student-email' });
      return;
    }
    try {
      const inviteToken = newInviteToken();
      const record = {
        ownerUid: String(caller.uid || '').trim(),
        ownerEmail: normaliseEmail(caller.email),
        mode,
        studentEmail,
        folderId: DEFAULT_DRIVE_FOLDER_ID,
        active: true,
        createdAt: FieldValue.serverTimestamp(),
      };
      await db.collection(WRITE_CRAFT_INVITE_COLLECTION).doc(hashInviteToken(inviteToken)).set(record);
      res.status(201).json({ ok: true, inviteToken, mode });
    } catch (error) {
      console.warn('[writecraft-invite] create failed:', error?.code || 'unknown');
      res.status(503).json({ ok: false, error: 'invite-create-failed' });
    }
  },
);

// The browser uses this only to decide whether to reveal the upload control.
// Submission performs the same check again, so hiding the button is not the
// security boundary. A student link is bound to the caller's verified email;
// a class link is bound to its teacher owner and serves any verified caller.
exports.writeCraftInviteAccess = onRequest(
  { region: 'us-central1', cors: true, maxInstances: 10 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'method-not-allowed' });
      return;
    }
    const auth = await verifiedWriteCraftCaller(req);
    if (!auth.decoded) {
      sendWriteCraftCallerError(res, auth);
      return;
    }
    const caller = auth.decoded;
    const canCreateInvite = isQualifiedInviteOwner(caller);
    const inviteToken = String(req.body?.inviteToken || '').trim();
    let canUpload = false;
    if (inviteToken) {
      try {
        canUpload = Boolean(await allowedWriteCraftInvite(inviteToken, caller));
      } catch (error) {
        if (error?.code !== 'invite-invalid') {
          writeCraftInviteError(res, error, 503);
          return;
        }
      }
    }
    res.status(200).json({ ok: true, canCreateInvite, canUpload });
  },
);

const WEEK_LIMIT = 1000; // same cap as the client's week-window query

// Existing accounts were required to verify email starting with the
// 2026-10-25 policy deployment. This endpoint checks Firebase Auth's
// server-owned creation metadata and places a short, rules-readable custom
// claim on eligible accounts. Client profile timestamps are never consulted.
exports.resolveLegacyEmailVerification = onRequest(
  { region: 'us-central1', cors: true, maxInstances: 10 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'method-not-allowed' });
      return;
    }
    const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!match) {
      res.status(401).json({ error: 'unauthenticated' });
      return;
    }

    try {
      const decoded = await getAuth().verifyIdToken(match[1], true);
      const [user, revocation] = await Promise.all([
        getAuth().getUser(decoded.uid),
        db.doc(`legacy_email_revocations/${decoded.uid}`).get(),
      ]);
      const claims = { ...(user.customClaims || {}) };
      const eligible = isEligibleLegacyAccount(user) && !revocation.exists;
      const hasClaim = claims.legacy_email_verified === true;
      if (hasClaim !== eligible) {
        if (eligible) claims.legacy_email_verified = true;
        else delete claims.legacy_email_verified;
        await getAuth().setCustomUserClaims(user.uid, claims);
      }
      res.status(200).json({ legacyEmailVerified: eligible });
    } catch (error) {
      // Revoked tokens and disabled/missing accounts must fail closed.
      console.warn('[legacy-email-verification] denied request:', error?.code || 'auth-error');
      res.status(401).json({ error: 'unauthenticated' });
    }
  },
);

// Explicit account-level legacy-access revocation for the site owner. The
// persistent marker prevents later resolver calls from re-grandfathering the
// account; refresh tokens are revoked so the change reaches the next token.
exports.revokeLegacyEmailVerification = onRequest(
  { region: 'us-central1', cors: true, maxInstances: 2 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'method-not-allowed' });
      return;
    }
    const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    const uid = typeof req.body?.uid === 'string' ? req.body.uid.trim() : '';
    if (!match || !uid || uid.length > 128) {
      res.status(400).json({ error: 'invalid-request' });
      return;
    }
    try {
      const auth = getAuth();
      const caller = await auth.verifyIdToken(match[1], true);
      if (caller.uid !== '5iLvnjzmV8QY7WFZhyTq6PIgcI63') {
        res.status(403).json({ error: 'permission-denied' });
        return;
      }
      const target = await auth.getUser(uid);
      const claims = { ...(target.customClaims || {}) };
      delete claims.legacy_email_verified;
      claims.legacy_email_revoked = true;
      await db.doc(`legacy_email_revocations/${uid}`).set({
        uid,
        revokedBy: caller.uid,
        revokedAt: FieldValue.serverTimestamp(),
      });
      await auth.setCustomUserClaims(uid, claims);
      await auth.revokeRefreshTokens(uid);
      res.status(200).json({ revoked: true });
    } catch (error) {
      console.warn('[legacy-email-verification] revoke failed:', error?.code || 'auth-error');
      res.status(400).json({ error: 'account-not-found-or-token-invalid' });
    }
  },
);

// FREE.AI ASK AI — server-side daily cap (owner ask 2026-12-31).
// Flow (SW v214): the browser sends the widget's {message,history}
// here with the user's Firebase token (fail-closed); this function
// verifies it, counts per uid/day in Firestore
// freeAiDaily/{uid}_{day} (Phnom Penh day, transaction BEFORE
// anything is sent — clearing storage/incognito or extra
// accounts/devices cannot reset it; owner uid exempt/uncounted),
// then forwards to free.ai (3 attempts, then refund + busy message).
//
// Upstream auth (v214): free.ai's handle page documents a
// programmatic owner-pays mode — the same embed-chat endpoint with
// `Authorization: Bearer <handle API key>` ("same dispatch the embed
// widget uses", the owner's curl snippet). The key is read
// server-side only: FREEAI_API_KEY env if set, else the
// function_config/freeai document's `apiKey` field (Admin SDK only;
// firestore.rules default-denies every client). NEVER log or return
// it. Without a configured key the forward falls back to the v212
// browser-like Origin headers. History: unauthenticated
// server-to-server calls were persistently 429-throttled from cloud
// egress in both regions (v209–v212) and the v213 reserve-then-direct
// browser call was also rejected live, so the documented API-key
// dispatch is now the primary path. The reserve/refund actions are
// kept for in-flight v213 tabs. Pure logic + unit tests:
// lib/freeAiChatProxy.cjs. Deploy is automatic on merge
// (functions-deploy workflow).
const freeAiChatSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// The free.ai handle API key (v214 API-key mode). Sources, in order:
// the FREEAI_API_KEY environment variable, then Firestore
// function_config/freeai's `apiKey` field (owner-managed in the
// Firebase console; the Admin SDK reads it server-side and
// firestore.rules default-denies it to every client). Cached 60s so
// setting/rotating the key takes effect within a minute without a
// redeploy. The value itself is never logged or returned.
let freeAiApiKeyCache = { value: '', expiresAt: 0 };
async function getFreeAiApiKey() {
  const envKey = typeof process.env.FREEAI_API_KEY === 'string'
    ? process.env.FREEAI_API_KEY.trim()
    : '';
  if (envKey) return envKey;
  const now = Date.now();
  if (freeAiApiKeyCache.expiresAt > now) return freeAiApiKeyCache.value;
  let value = '';
  try {
    const snap = await db.doc('function_config/freeai').get();
    const raw = snap.exists ? snap.data()?.apiKey : '';
    value = typeof raw === 'string' ? raw.trim() : '';
  } catch (error) {
    console.warn('[freeai-chat] api key config read failed:', error?.code || 'unknown');
  }
  freeAiApiKeyCache = { value, expiresAt: now + 60000 };
  return value;
}

exports.freeAiChat = onRequest(
  // asia-southeast1 (Singapore): closer to Cambodia + a fresh egress
  // IP pool — the us-central1 egress was persistently burst-throttled
  // by free.ai (every attempt 429, owner screenshot 2026-12-31).
  // 120s timeout budgets 3 fetch attempts (15s each) + retry waits.
  { region: 'asia-southeast1', cors: true, maxInstances: 10, timeoutSeconds: 120 },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'method-not-allowed' });
      return;
    }
    const match = /^Bearer\s+(.+)$/i.exec(req.get('authorization') || '');
    if (!match) {
      res
        .status(401)
        .json({ error: 'unauthenticated', detail: 'Please sign in again to use Ask AI.' });
      return;
    }
    let uid;
    try {
      uid = (await getAuth().verifyIdToken(match[1], true)).uid;
    } catch {
      res
        .status(401)
        .json({ error: 'unauthenticated', detail: 'Please sign in again to use Ask AI.' });
      return;
    }

    const counterRef = isOwnerUid(uid)
      ? null
      : db.collection('freeAiDaily').doc(counterDocId(uid, dayKeyInPhnomPenh()));

    // Reservation actions (v213 clients): count first, browser then
    // calls free.ai directly; refund decrements after a failed call.
    const action = req.body && typeof req.body === 'object' ? req.body.action : undefined;
    if (action === 'reserve' || action === 'refund') {
      if (!counterRef) {
        res.status(200).json(action === 'reserve' ? { allowed: true } : { refunded: true });
        return;
      }
      try {
        let allowed = false;
        await db.runTransaction(async (tx) => {
          const snap = await tx.get(counterRef);
          const count = snap.exists ? snap.data()?.count : 0;
          if (action === 'refund') {
            tx.set(
              counterRef,
              { count: refundedCount(count), updatedAt: FieldValue.serverTimestamp() },
              { merge: true },
            );
            return;
          }
          const decision = decideFreeAiChat({ count, isOwner: false });
          if (!decision.allow) return;
          tx.set(
            counterRef,
            { count: decision.count + 1, updatedAt: FieldValue.serverTimestamp() },
            { merge: true },
          );
          allowed = true;
        });
        if (action === 'refund') {
          res.status(200).json({ refunded: true });
          return;
        }
        if (!allowed) {
          res.set('x-cmc-daily-limit', '1');
          res.status(429).json({ error: 'daily-limit-exceeded', detail: DAILY_LIMIT_DETAIL });
          return;
        }
        res.status(200).json({ allowed: true });
      } catch (error) {
        console.warn('[freeai-chat] counter transaction failed:', error?.code || 'unknown');
        res.status(503).json({
          error: 'counter-unavailable',
          detail: 'Ask AI is temporarily unavailable. Please try again in a few minutes.',
        });
      }
      return;
    }

    // Forward path (v214 clients; also v212): count, then proxy to
    // free.ai with the handle API key when configured (see above).
    const chatBody = sanitizeChatBody(req.body);
    if (!chatBody) {
      res
        .status(400)
        .json({ error: 'invalid-request', detail: 'Please type a message and try again.' });
      return;
    }

    if (counterRef) {
      let allowed = false;
      try {
        await db.runTransaction(async (tx) => {
          const snap = await tx.get(counterRef);
          const decision = decideFreeAiChat({
            count: snap.exists ? snap.data()?.count : 0,
            isOwner: false,
          });
          if (!decision.allow) return;
          tx.set(
            counterRef,
            { count: decision.count + 1, updatedAt: FieldValue.serverTimestamp() },
            { merge: true },
          );
          allowed = true;
        });
      } catch (error) {
        console.warn('[freeai-chat] counter transaction failed:', error?.code || 'unknown');
        res.status(503).json({
          error: 'counter-unavailable',
          detail: 'Ask AI is temporarily unavailable. Please try again in a few minutes.',
        });
        return;
      }
      if (!allowed) {
        res.set('x-cmc-daily-limit', '1');
        res.status(429).json({ error: 'daily-limit-exceeded', detail: DAILY_LIMIT_DETAIL });
        return;
      }
    }

    // Give the counted question back when free.ai never answers, so a
    // busy/broken upstream cannot burn a member's daily quota.
    const refundCountedQuestion = async () => {
      if (!counterRef) return;
      try {
        await db.runTransaction(async (tx) => {
          const snap = await tx.get(counterRef);
          if (!snap.exists) return;
          tx.set(
            counterRef,
            { count: refundedCount(snap.data()?.count), updatedAt: FieldValue.serverTimestamp() },
            { merge: true },
          );
        });
      } catch (error) {
        console.warn('[freeai-chat] refund failed:', error?.code || 'unknown');
      }
    };

    const freeAiApiKey = await getFreeAiApiKey();

    for (let attempt = 0; attempt < UPSTREAM_MAX_ATTEMPTS; attempt++) {
      let upstream;
      try {
        upstream = await fetch(FREEAI_ENDPOINT, {
          method: 'POST',
          headers: upstreamHeaders(freeAiApiKey),
          body: JSON.stringify(chatBody),
          signal: AbortSignal.timeout(15000),
        });
      } catch (error) {
        console.warn(
          '[freeai-chat] upstream fetch failed (attempt %d):',
          attempt + 1,
          error?.name || 'fetch-error',
        );
        if (attempt + 1 < UPSTREAM_MAX_ATTEMPTS) {
          await freeAiChatSleep(upstreamRetryDelayMs({ attempt, retryAfterSeconds: null }));
          continue;
        }
        await refundCountedQuestion();
        res.status(502).json({
          error: 'upstream_unavailable',
          detail: 'Chat is temporarily unavailable. Try again shortly.',
        });
        return;
      }
      const text = await upstream.text();
      let data = null;
      try {
        data = JSON.parse(text || '{}');
      } catch {
        data = null;
      }
      if (upstream.ok && data && typeof data.response === 'string') {
        res.status(200).json({ response: data.response });
        return;
      }
      console.warn(
        '[freeai-chat] upstream status',
        upstream.status,
        'api-key', freeAiApiKey ? 'configured' : 'absent',
        'attempt',
        attempt + 1,
        'retry-after',
        upstream.headers.get('retry-after'),
        'error',
        (data && typeof data === 'object' && data.error) || 'unknown',
      );
      if (isRetryableUpstreamStatus(upstream.status) && attempt + 1 < UPSTREAM_MAX_ATTEMPTS) {
        const waitMs = upstreamRetryDelayMs({
          attempt,
          retryAfterSeconds: parseRetryAfterSeconds(upstream.headers.get('retry-after')),
        });
        await freeAiChatSleep(waitMs);
        continue;
      }
      await refundCountedQuestion();
      if (upstream.status === 429) {
        // The widget maps error:'rate_limited' to a fixed string and
        // ignores detail; an unmapped code lets our clearer busy
        // message through. No x-cmc-daily-limit header: the user may
        // retry, and the question was refunded above.
        res.status(429).json({ error: 'upstream-busy', detail: BUSY_DETAIL });
        return;
      }
      // Pass free.ai's own error shape through (origin_not_allowed,
      // owner_out_of_credits, ...) so the widget keeps mapping it to
      // friendly messages.
      res
        .status(upstream.status || 502)
        .json(
          data && typeof data === 'object'
            ? data
            : {
                error: 'upstream_unavailable',
                detail: 'Chat is temporarily unavailable. Try again shortly.',
              },
        );
      return;
    }
  },
);

// STAR DUST — inert until the owner configures star_dust_config/current AND
// a trusted server-side activity grader writes a verified completion receipt.
// No client callable or client-writable collection can mint points. The
// transaction id is the completion id, so Cloud Functions retries are safe.
exports.mintStarDustForVerifiedCompletion = onDocumentCreated(
  {
    document: 'verified_activity_completions/{uid}/activities/{completionId}',
    region: 'us-central1',
    retry: true,
    maxInstances: 10,
  },
  async (event) => {
    const { uid, completionId } = event.params;
    if (!uid || !completionId || !/^[a-zA-Z0-9_-]{1,128}$/.test(completionId)) return;
    const completion = event.data?.data();
    if (!completion || completion.uid !== uid) return;

    const [user, policySnap] = await Promise.all([
      getAuth().getUser(uid).catch(() => null),
      db.doc('star_dust_config/current').get(),
    ]);
    if (!user || !user.emailVerified || user.disabled || !policySnap.exists) return;
    const reward = rewardForVerifiedCompletion(completion, policySnap.data());
    if (!reward) return; // reward rates are intentionally unset until approved

    const accountRef = db.doc(`star_dust_accounts/${uid}`);
    const ledgerRef = accountRef.collection('transactions').doc(completionId);
    await db.runTransaction(async (transaction) => {
      const [ledgerSnap, accountSnap] = await Promise.all([
        transaction.get(ledgerRef),
        transaction.get(accountRef),
      ]);
      if (ledgerSnap.exists) return; // idempotent on event retries / duplicate deliveries

      const account = accountSnap.exists ? accountSnap.data() : {};
      const balance = account.balance === undefined ? 0 : account.balance;
      const lifetimeEarned = account.lifetimeEarned === undefined ? 0 : account.lifetimeEarned;
      if (!validWalletBalance(balance) || !validWalletBalance(lifetimeEarned)) {
        throw new Error(`Invalid Star Dust wallet numbers for ${uid}`);
      }
      if (!validWalletBalance(balance + reward.amount) || !validWalletBalance(lifetimeEarned + reward.amount)) {
        throw new Error(`Star Dust wallet limit exceeded for ${uid}`);
      }

      const now = FieldValue.serverTimestamp();
      transaction.set(accountRef, {
        uid,
        balance: balance + reward.amount,
        lifetimeEarned: lifetimeEarned + reward.amount,
        schemaVersion: 1,
        updatedAt: now,
        ...(accountSnap.exists ? {} : { createdAt: now }),
      }, { merge: true });
      transaction.create(ledgerRef, {
        type: 'earned',
        amount: reward.amount,
        activityType: reward.activityType,
        activityId: reward.activityId,
        completionId,
        policyVersion: reward.policyVersion,
        createdAt: now,
      });
    });
  },
);

exports.rollupTicker = onSchedule(
  {
    schedule: 'every 5 minutes',
    timeZone: 'Asia/Phnom_Penh',
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 120,
    maxInstances: 1, // 5-min schedule, seconds-long run — never overlap
  },
  async () => {
    const now = Date.now();
    const weekStart = new Date(weekStartMs(now));

    // Same three reads the client used to pay per poll — now paid once for
    // every visitor. count() aggregations give EXACT all-time totals (never
    // capped by a page size).
    const [weekSnap, totalSnap, assignSnap] = await Promise.all([
      db
        .collection('drill_attempts')
        .where('submittedAt', '>=', weekStart)
        .orderBy('submittedAt', 'desc')
        .limit(WEEK_LIMIT)
        .get(),
      db.collection('drill_attempts').count().get(),
      db.collection('drill_attempts').where('drillSource', '==', 'assignment').count().get(),
    ]);

    const attempts = weekSnap.docs.map((d) => {
      const v = d.data();
      const raw = v.submittedAt;
      // Firestore timestamps arrive as Date via the Admin SDK; tolerate
      // ISO strings in case any historic row stored one.
      const ms = raw && typeof raw.toMillis === 'function' ? raw.toMillis() : Date.parse(raw) || 0;
      return {
        drillSource: typeof v.drillSource === 'string' ? v.drillSource : 'unknown',
        studentName: typeof v.studentName === 'string' ? v.studentName : 'Anonymous',
        scorePct: Number(v.scorePct) || 0,
        submittedAt: ms,
      };
    });

    const { stats, leaderboard } = computeTickerStats(attempts, now, {
      totalDrills: totalSnap.data().count,
      assignmentsTotal: assignSnap.data().count,
    });

    await db.doc('ticker_stats/latest').set({
      ...stats,
      leaderboard,
      // Plain ISO string (not a server timestamp) so the client's freshness
      // check can Date.parse() it straight out of the REST payload.
      updatedAt: new Date(now).toISOString(),
    });
  },
);

// ── Kid 11 homework archive (daily) ────────────────────────────────────────
//
// What this does
//   Every evening it reads the seven Grade-11 online-homework pages out of
//   drill_attempts ONCE (one equality query per page — the same single-field
//   index the teacher's live sheet already uses, so no composite index is
//   needed) and writes three small documents per page to
//   homework_exports/<page>__hw<1|2|3>: a ready-made CSV score sheet plus the
//   counts a teacher needs to see at a glance.
//
// Why
//   The live "Scores" sheet re-reads the whole page list every time it opens
//   and again whenever the row count changes — correct for "who handed in
//   just now", but a poor permanent record: the read is capped, it costs a
//   full page read per view, and nothing would survive a term-end cleanup of
//   drill_attempts. This function pays that read once a day and stores the
//   answer, so a teacher can download a term's worth of sheets instantly.
//
// Cost (why this stays inside the free tier)
//   7 queries + 21 small writes per day, on rows that exist anyway. Firestore
//   keeps the same free allowances on Blaze (50K reads / 20K writes per day),
//   so this is well under 1% of them. Cloud Scheduler's first three jobs are
//   free and this is one job at maxInstances:1 — a stuck run cannot fan out.
//
// Deploy
//   firebase deploy --only functions,firestore:rules
//   (firestore.rules grants teacher-only READ on homework_exports; writes
//   stay server-only — the Admin SDK bypasses security rules.)
exports.exportHomeworkSheets = onSchedule(
  {
    schedule: '0 21 * * *', // 21:00 Cambodia time, after the school day
    timeZone: 'Asia/Phnom_Penh',
    region: 'us-central1',
    memory: '256MiB',
    timeoutSeconds: 120,
    maxInstances: 1,
  },
  async () => {
    const now = Date.now();
    const batch = db.batch();

    for (const slug of KID11_HOMEWORK_SLUGS) {
      // Equality-only query: automatic single-field index, no composite index.
      // 3000 matches HOMEWORK_FETCH_CAP in src/lib/kidHomework.ts.
      const snap = await db
        .collection('drill_attempts')
        .where('drillSlug', '==', slug)
        .limit(3000)
        .get();

      const rows = snap.docs
        .map((d) => parseHomeworkRow(d.data()))
        .filter((row) => row !== null);

      for (const { docId, fields } of buildHomeworkExports({ slug, rows, now })) {
        batch.set(db.doc(`homework_exports/${docId}`), fields);
      }
    }

    await batch.commit();
  },
);
