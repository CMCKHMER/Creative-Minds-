// Firebase Auth REST API — no SDK required for the sign-in call itself.
//
// The static HTML pages in public/ (toefl-ibt, biweek-planner, rfc3, etc.)
// already submit scores to Firestore using the Firebase ID Token stored in
// localStorage as `cmc-student-token`. This module produces the same
// token via the Firebase Auth REST API, so a React-side sign-in here is
// recognized by every standalone HTML page in the same project.
//
// After a successful REST sign-in the session is ALSO mirrored into the
// Firebase SDK auth state (lazy, fire-and-forget) so SDK surfaces — the
// dashboard's realtime listeners, the leaderboard — see the same user.
// Conversely studentAuth.ts persists this module's localStorage keys when
// the SDK path signs someone in. The two auth systems stay in sync.
//
// Expired ID tokens are refreshed through the securetoken grant using the
// persisted `cmc-student-refresh-token` (see getValidIdToken / ensureFreshSession).
//
// Config comes from ./firebase (single source of truth: env var with a
// verified fallback) so the REST and SDK paths can never disagree on the
// API key or project id.

import { firebaseConfig, firebaseConfigured as sdkFirebaseConfigured } from './firebase';
import { selfHealStoredStudentName } from './studentName';
import {
  ADMIN_UIDS,
  checkIsAdminUid,
  clearPendingSignupMeta,
  ensureTeacherAllowlist,
  fetchOwnUserProfile,
  fetchTeacherAccessConfig,
  isAccountType,
  isEduEmailDomain,
  loadPendingSignupMeta,
  readCachedTeacherAccess,
  resolveEffectiveAccess,
  savePendingSignupMeta,
  upsertUserProfileDoc,
  type AccountType,
} from './userProfile';

export { ADMIN_UIDS, type AccountType };

const API_KEY = (firebaseConfig.apiKey || '').trim();
export const FIREBASE_PROJECT_ID = (firebaseConfig.projectId || '').trim() || 'creative-minds-cambodia';

// Same answer as ./firebase — the REST and SDK paths must agree on whether
// Firebase is usable (this used to be a second, looser check).
export const firebaseConfigured = sdkFirebaseConfigured;

const BASE = 'https://identitytoolkit.googleapis.com/v1';

export interface FirebaseSession {
  idToken: string;
  refreshToken: string;
  localId: string;
  email: string;
  displayName?: string | null;
  emailVerified: boolean;
  expiresIn: number; // seconds until idToken expires
  expiresAt: number; // epoch ms when idToken expires
  /** True when the verification email was dispatched successfully at
   *  sign-up; false means the UI should steer the user to "Resend". */
  verificationSent?: boolean;
  /**
   * Effective gating role ('teacher' = verified teacher or admin;
   * 'student' = student, general user, or unverified teacher).
   */
  role?: 'teacher' | 'student';
  /** Self-identified user category ('student' | 'teacher' | 'user'). */
  accountType?: AccountType;
  /** True when the account holds verified teacher (or admin) privileges. */
  teacherVerified?: boolean;
  /** True when the user selected 'teacher' but awaits admin verification. */
  isPendingTeacher?: boolean;
  /** True when Google/REST sign-in found no recorded accountType yet and
   *  the UI should prompt the user to identify as Student / Teacher / User. */
  needsAccountTypePrompt?: boolean;
}

interface RawAuthResponse {
  idToken: string;
  refreshToken: string;
  localId: string;
  email: string;
  displayName?: string | null;
  emailVerified?: boolean;
  expiresIn?: string;
}

interface AuthError {
  error?: {
    code?: number;
    message?: string;
    errors?: { message?: string; reason?: string }[];
  };
}

// Firebase Identity Toolkit error codes — used to map raw API errors to
// friendly, actionable user-facing messages. See:
// https://firebase.google.com/docs/reference/rest/auth#section-error-codes
export type FirebaseAuthErrorCode =
  | 'EMAIL_EXISTS'
  | 'EMAIL_NOT_FOUND'
  | 'INVALID_PASSWORD'
  | 'INVALID_LOGIN_CREDENTIALS'
  | 'WEAK_PASSWORD'
  | 'TOO_MANY_ATTEMPTS_TRY_LATER'
  | 'OPERATION_NOT_ALLOWED'
  | 'EMAIL_NOT_VERIFIED'
  | 'INVALID_EMAIL'
  | 'USER_DISABLED'
  | 'USER_NOT_FOUND'
  | 'EXPIRED_ID_TOKEN'
  | 'INVALID_ID_TOKEN'
  | 'unknown';

export interface FirebaseAuthError extends Error {
  code: FirebaseAuthErrorCode;
  rawMessage: string;
  /** Post-cutoff sign-ins blocked by the verification gate carry the
   *  (unpersisted) session so the UI can offer a working "Resend verification" button. */
  pendingSession?: FirebaseSession;
  /** Whether a fresh verification message was successfully dispatched. */
  verificationSent?: boolean;
}

/**
 * Map a raw Firebase Auth REST error response to a friendly error with a
 * known code so the calling UI can branch on it (e.g., show a "Sign in
 * instead?" button when sign-up returns EMAIL_EXISTS).
 */
function toAuthError(e: unknown): FirebaseAuthError {
  const err = (e as AuthError)?.error;
  const raw = err?.message || (e instanceof Error ? e.message : 'Authentication failed.');

  // Firebase REST errors look like: "EMAIL_EXISTS" or "WEAK_PASSWORD : Password
  // should be at least 6 characters" or "INVALID_PASSWORD : The password is
  // invalid or the user does not have a password."
  const colonIdx = raw.indexOf(':');
  const codeRaw = colonIdx > 0 && colonIdx < 40 ? raw.slice(0, colonIdx).trim() : raw.trim();
  const detailRaw = colonIdx > 0 && colonIdx < 40 ? raw.slice(colonIdx + 1).trim() : '';

  const KNOWN_CODES: readonly string[] = [
    'EMAIL_EXISTS', 'EMAIL_NOT_FOUND', 'INVALID_PASSWORD', 'INVALID_LOGIN_CREDENTIALS', 'WEAK_PASSWORD',
    'TOO_MANY_ATTEMPTS_TRY_LATER', 'OPERATION_NOT_ALLOWED', 'INVALID_EMAIL',
    'USER_DISABLED', 'USER_NOT_FOUND', 'EXPIRED_ID_TOKEN', 'INVALID_ID_TOKEN',
    'EMAIL_NOT_VERIFIED',
  ];
  const code = (KNOWN_CODES.includes(codeRaw) ? codeRaw : 'unknown') as FirebaseAuthErrorCode;

  // Friendly messages — leave the specific actionable guidance to the
  // calling UI (it knows the current mode: sign-up vs sign-in vs reset).
  const friendly: Record<FirebaseAuthErrorCode, string> = {
    EMAIL_EXISTS: 'An account with this email already exists. Try signing in instead, or use "Forgot password?" to reset.',
    EMAIL_NOT_FOUND: 'No account exists with this email. Try creating a new account instead.',
    INVALID_PASSWORD: 'Wrong password. Double-check it, or use "Forgot password?" to reset.',
    INVALID_LOGIN_CREDENTIALS: 'Wrong email or password. Double-check both, or use "Forgot password?" to reset.',
    WEAK_PASSWORD: 'Password must be at least 8 characters and not commonly used. Try a longer, more unique password.',
    TOO_MANY_ATTEMPTS_TRY_LATER: 'Too many attempts. Wait a minute or two and try again. (This protects against automated attacks.)',
    OPERATION_NOT_ALLOWED: 'Email/Password sign-in is not enabled for this Firebase project. Contact the site administrator.',
    EMAIL_NOT_VERIFIED: 'Please verify your email before signing in. We just sent a fresh verification link to your inbox — open it, click “Verify”, then sign in again.',
    INVALID_EMAIL: 'That email address looks malformed. Check for typos (e.g., missing @ or .com).',
    USER_DISABLED: 'This account has been disabled by an administrator. Contact the site administrator.',
    USER_NOT_FOUND: 'No account exists with this email. Try creating a new account instead.',
    EXPIRED_ID_TOKEN: 'Your session has expired. Please sign in again.',
    INVALID_ID_TOKEN: 'Your session is invalid. Please sign in again.',
    unknown: detailRaw || raw || 'Authentication failed. Please try again.',
  };

  const error = new Error(friendly[code]) as FirebaseAuthError;
  error.code = code;
  error.rawMessage = raw;
  return error;
}

/** For backward compatibility — anywhere that still calls parseAuthError. */
export function parseAuthError(e: unknown): string {
  return toAuthError(e).message;
}

async function authFetch(endpoint: string, body: Record<string, unknown>): Promise<FirebaseSession> {
  if (!API_KEY) {
    throw new Error('Firebase is not configured. Set VITE_FIREBASE_API_KEY in your .env.local.');
  }
  const url = `${BASE}${endpoint}?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data: RawAuthResponse | AuthError = await res.json().catch(() => ({}));
  if (!res.ok || !(data as RawAuthResponse).idToken) {
    throw toAuthError(data);
  }
  const r = data as RawAuthResponse;
  const expiresInSec = Number(r.expiresIn || '3600');
  return {
    idToken: r.idToken,
    refreshToken: r.refreshToken,
    localId: r.localId,
    email: r.email,
    displayName: r.displayName ?? null,
    // The REST responses (signUp / signInWithPassword) do NOT include an
    // emailVerified field — the server-minted `email_verified` claim inside
    // the ID token is the only reliable signal. Verified live Oct 2026.
    emailVerified: tokenEmailVerified(r.idToken) ?? r.emailVerified ?? false,
    expiresIn: expiresInSec,
    expiresAt: Date.now() + expiresInSec * 1000,
  };
}

export interface SignUpInput {
  email: string;
  password: string;
  displayName?: string;
  school?: string;
  grade?: string;
  /** Explicit user category selected at sign-up ('student' | 'teacher' | 'user'). */
  accountType?: AccountType;
  /** Legacy fallback role — prefer `accountType`. */
  role?: 'teacher' | 'student';
  /** Free-text teaching role for the stored profile (e.g. "ESL / TOEFL
   *  Teacher"). Profile metadata only — never used for gating. */
  teachingRole?: string;
}

export async function signUpWithEmail(input: SignUpInput): Promise<FirebaseSession> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const chosenType: AccountType = isAccountType(input.accountType)
    ? input.accountType
    : input.role === 'teacher'
      ? 'teacher'
      : 'student';

  const session = await authFetch('/accounts:signUp', {
    email: normalizedEmail,
    password: input.password,
    returnSecureToken: true,
    displayName: input.displayName || undefined,
  });

  // Remember the chosen account type + profile fields locally AND write the
  // initial `users/{uid}` document while the brand-new auth token exists so
  // the site owner knows immediately whether this signup is a student,
  // teacher, or general user.
  savePendingSignupMeta(normalizedEmail, {
    accountType: chosenType,
    displayName: input.displayName?.trim() || undefined,
    school: input.school?.trim() || undefined,
    grade: input.grade?.trim() || undefined,
    teachingRole: input.teachingRole?.trim() || undefined,
  });
  void upsertUserProfileDoc({
    uid: session.localId,
    idToken: session.idToken,
    email: session.email,
    displayName: input.displayName?.trim() || session.displayName,
    accountType: chosenType,
    emailVerified: false,
    school: input.school,
    grade: input.grade,
    teachingRole: input.teachingRole,
    isNewSignup: true,
  });

  // SECURITY: every account starts unverified. A usable session is NOT
  // persisted to localStorage and NOT mirrored into the SDK auth state —
  // the user must first prove the address is theirs by clicking the
  // verification link in their inbox.
  try {
    await sendEmailVerification(session.idToken);
    session.verificationSent = true;
  } catch {
    session.verificationSent = false; // UI steers the user to "Resend"
  }

  // Preview the effective access the account will hold after email verification.
  const preview = resolveEffectiveAccess({
    uid: session.localId,
    email: session.email,
    emailVerified: true,
    accountType: chosenType,
    teacherAccess: readCachedTeacherAccess(),
  });
  session.role = preview.role;
  session.accountType = preview.accountType;
  session.teacherVerified = preview.isVerifiedTeacher;
  session.isPendingTeacher = preview.isPendingTeacher;
  return session;
}

export interface SignInInput {
  email: string;
  password: string;
  /** User type selected in the sign-in prompt ('student' | 'teacher' | 'user'). */
  accountType?: AccountType;
}

/** Resolve account type + live teacher verification status, persist localStorage,
 *  and sync Firestore `users/{uid}` (+ `teachers/{uid}` allowlist when verified). */
async function finalizeAuthenticatedSession(
  session: FirebaseSession,
  explicitAccountType?: AccountType,
): Promise<FirebaseSession> {
  const stored = loadStoredProfile(session.localId);
  const pending = loadPendingSignupMeta(session.email);
  const [teacherAccess, remoteProfile] = await Promise.all([
    fetchTeacherAccessConfig(),
    fetchOwnUserProfile(session.localId, session.idToken),
  ]);

  const knownType: AccountType | null = isAccountType(explicitAccountType)
    ? explicitAccountType
    : pending?.accountType
      ?? remoteProfile?.accountType
      ?? (isAccountType(stored.accountType) ? stored.accountType : null);

  const access = resolveEffectiveAccess({
    uid: session.localId,
    email: session.email,
    emailVerified: session.emailVerified,
    accountType: knownType,
    teacherAccess,
  });

  const mergedDisplayName =
    session.displayName
    || pending?.displayName
    || stored.displayName
    || remoteProfile?.displayName
    || undefined;
  const mergedSchool = pending?.school || stored.school || remoteProfile?.school || undefined;
  const mergedGrade = pending?.grade || stored.grade || remoteProfile?.grade || undefined;
  const mergedTeachingRole =
    pending?.teachingRole || stored.teachingRole || remoteProfile?.teachingRole || undefined;

  persistSession(session, {
    displayName: mergedDisplayName,
    school: mergedSchool,
    grade: mergedGrade,
    role: access.role,
    accountType: access.accountType,
    accountTypeConfirmed: Boolean(knownType) || access.isAdmin,
    teacherVerified: access.isVerifiedTeacher,
    teachingRole: mergedTeachingRole,
  });

  if (pending) clearPendingSignupMeta(session.email);

  // Sync profile record to Firestore so admin always has up-to-date user classification.
  if (knownType || access.isAdmin || remoteProfile) {
    void upsertUserProfileDoc({
      uid: session.localId,
      idToken: session.idToken,
      email: session.email,
      displayName: mergedDisplayName,
      accountType: access.accountType,
      emailVerified: session.emailVerified,
      school: mergedSchool,
      grade: mergedGrade,
      teachingRole: mergedTeachingRole,
      isNewSignup: !remoteProfile,
      countSignIn: true,
    });
  }
  if (access.isVerifiedTeacher && !access.isAdmin) {
    void ensureTeacherAllowlist(
      session.localId,
      session.email,
      mergedDisplayName || '',
      session.idToken,
    );
  }

  return {
    ...session,
    displayName: mergedDisplayName ?? session.displayName,
    role: access.role,
    accountType: access.accountType,
    teacherVerified: access.isVerifiedTeacher,
    isPendingTeacher: access.isPendingTeacher,
    needsAccountTypePrompt: !knownType && !access.isAdmin,
  };
}

export async function signInWithEmail(input: SignInInput): Promise<FirebaseSession> {
  let session = await authFetch('/accounts:signInWithPassword', {
    email: input.email.trim().toLowerCase(),
    password: input.password,
    returnSecureToken: true,
  });
  if (!session.emailVerified) session = await refreshLegacyEmailSession(session);
  // New accounts still require email confirmation. Pre-policy accounts pass
  // only after the trusted endpoint mints a claim from Auth creation metadata.
  if (!session.emailVerified) {
    if (isAccountType(input.accountType)) {
      savePendingSignupMeta(session.email, { accountType: input.accountType });
    }
    let verificationSent = true;
    try {
      await sendEmailVerification(session.idToken);
    } catch {
      verificationSent = false;
    }
    const err = toAuthError({ error: { message: 'EMAIL_NOT_VERIFIED' } });
    err.pendingSession = session;
    err.verificationSent = verificationSent;
    throw err;
  }
  const enriched = await finalizeAuthenticatedSession(session, input.accountType);
  // Mirror the session into the SDK auth state (dashboard/listeners).
  bridgeToSdk(input.email.trim().toLowerCase(), input.password);
  return enriched;
}

// ── Google (Gmail) sign-in ───────────────────────────────────────────
// Uses the Firebase SDK popup flow — the Identity Toolkit REST API has no
// OAuth broker, and the SDK is already a lazy dependency (bridgeToSdk uses
// it). On success the SDK auth state is ALREADY signed in (the popup IS the
// SDK session — dashboard listeners just work, no bridgeToSdk call needed);
// persistSession mirrors it into the same localStorage keys every static
// worksheet page reads, so the two auth worlds stay aligned.

function googleAuthError(e: unknown): Error {
  const code = String((e as { code?: string })?.code || '');
  const MESSAGES: Record<string, string> = {
    'auth/operation-not-allowed':
      'Google sign-in is not enabled for this Firebase project yet. In Firebase Console → Authentication → Sign-in method, enable the "Google" provider, then try again.',
    'auth/unauthorized-domain':
      `This domain (${typeof location !== 'undefined' ? location.host : 'this page'}) is not authorized for Google sign-in. In Firebase Console → Authentication → Settings → Authorized domains, add cmckhmer.github.io (plus localhost for testing).`,
    'auth/popup-blocked':
      'The browser blocked the Google sign-in window. Allow pop-ups for this site, open this link in Chrome or Safari (if inside Telegram/Messenger), or sign in with email and password instead.',
    'auth/popup-closed-by-user':
      'Google sign-in was cancelled — the window closed before it finished.',
    'auth/cancelled-popup-request':
      'Another Google sign-in window is already open. Finish or close it first.',
    'auth/account-exists-with-different-credential':
      'This Google email already has a password account on CMC. Sign in with that email and password instead — or pick a different Google account.',
    'auth/network-request-failed':
      'Network unreachable — check the connection and try again.',
    'auth/user-disabled':
      'This account has been disabled by an administrator. Contact the site administrator.',
  };
  return new Error(MESSAGES[code] || 'Google sign-in failed. Please try again.');
}

/** Decode a Firebase ID-token payload (JWT part 2) into a claims object. */
function decodeIdTokenClaims(idToken: string): Record<string, unknown> {
  try {
    const b64 = (idToken.split('.')[1] || '').replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
        .split('')
        .map((c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0'))
        .join(''),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return {};
  }
}

/** The google.com identity email nested under the `firebase` claim. */
function googleIdentityEmail(claims: Record<string, unknown>): string {
  const fb = claims.firebase as { identities?: { 'google.com'?: unknown[] } } | undefined;
  const ids = fb?.identities?.['google.com'];
  if (Array.isArray(ids)) {
    const found = ids.find((x) => typeof x === 'string' && (x as string).includes('@'));
    if (typeof found === 'string') return found;
  }
  return '';
}

/**
 * Sign in (or auto-create an account) with a Google / Gmail account through
 * a popup. Google verifies the email server-side, so the verification gate
 * passes naturally — the role still comes from the email domain (contains
 * "edu" → teacher), exactly like password accounts.
 */
export async function signInWithGoogle(accountType?: AccountType): Promise<FirebaseSession> {
  const { getFirebaseAuth } = await import('./firebase');
  const auth = await getFirebaseAuth();
  if (!auth) throw new Error('Firebase is not configured.');
  const { GoogleAuthProvider, getAdditionalUserInfo, signInWithPopup } = await import('firebase/auth');
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  // Defaults already include email+profile; request them EXPLICITLY so a
  // consent-screen scope change can never silently drop the email.
  provider.addScope('email');
  provider.addScope('profile');
  let uid: string;
  let email: string;
  let displayName: string | null;
  let refreshToken: string;
  let idToken: string;
  let diag = '';
  try {
    const cred = await signInWithPopup(auth, provider);
    uid = cred.user.uid;
    displayName = cred.user.displayName;
    refreshToken = cred.user.refreshToken;
    idToken = await cred.user.getIdToken();
    // Some Google accounts come back with an EMPTY top-level email even
    // though the OAuth flow completed (supervised/Family-Link accounts,
    // Workspace accounts with contact sharing off, stale user records).
    // Recover the address from every place it can hide, in priority order:
    // user record → provider entries → raw OAuth profile → ID-token claims
    // (email claim, then firebase.identities.google.com) → server reload.
    const providerEmails = cred.user.providerData.map((p) => p.email).filter((x): x is string => !!x);
    const profile = (getAdditionalUserInfo(cred)?.profile || {}) as Record<string, unknown>;
    const claims = decodeIdTokenClaims(idToken);
    email = cred.user.email
      || providerEmails[0]
      || (typeof profile.email === 'string' && profile.email ? profile.email : '')
      || (typeof claims.email === 'string' && claims.email ? claims.email : '')
      || googleIdentityEmail(claims)
      || '';
    if (!email) {
      try {
        await cred.user.reload();
        const fresh = auth.currentUser;
        email = fresh?.email || fresh?.providerData.map((p) => p.email).filter((x): x is string => !!x)[0] || '';
      } catch { /* reload failed — fall through to the friendly error */ }
    }
    // Compact diagnostic so a user screenshot of the failure pinpoints
    // exactly which sources existed: pd = provider entries with an email,
    // pf = OAuth profile keys, tk = ID-token email claim, nw = new account.
    diag = `pd=${providerEmails.length} pf=${Object.keys(profile).slice(0, 6).join('+') || '-'} tk=${typeof claims.email === 'string' && claims.email ? '1' : '0'} nw=${getAdditionalUserInfo(cred)?.isNewUser ? '1' : '0'}`;
  } catch (e) {
    // Surface whatever diagnostics we captured before the popup failed.
    if (diag) console.warn('[cmc-auth] Google sign-in failed after popup — diag:', diag);
    throw googleAuthError(e);
  }
  if (!email) {
    console.warn('[cmc-auth] Google sign-in completed without an email — diagnostics:', diag);
    throw new Error(`Google did not share an email address for this account (diag ${diag}). Try a different Google account — a personal @gmail.com account works best — or sign up with an email and password instead.`);
  }
  const session: FirebaseSession = {
    idToken,
    refreshToken,
    localId: uid,
    email,
    displayName,
    // The server-minted claim inside the fresh token is authoritative
    // (firestore.rules isVerifiedUser reads the same claim).
    emailVerified: tokenEmailVerified(idToken) ?? true,
    expiresIn: 3600,
    expiresAt: Date.now() + 3600_000,
  };
  if (!session.emailVerified) {
    // Practically unreachable for Google accounts — kept as a hard gate so
    // the verification invariant can never be bypassed by any provider.
    throw new Error('Your Google account email is not verified — confirm it with Google first, then try again.');
  }
  return finalizeAuthenticatedSession(session, accountType);
}

/** Update or confirm the signed-in user's account type ('student' | 'teacher' | 'user')
 *  and sync both localStorage and Firestore `users/{uid}`. */
export async function updateSessionAccountType(
  accountType: AccountType,
  extra?: { school?: string; grade?: string; teachingRole?: string },
): Promise<RestoredSession | null> {
  const current = restoreSession();
  if (!current) return null;
  const token = (await getValidIdToken().catch(() => null)) || current.idToken;
  const [teacherAccess, remoteProfile] = await Promise.all([
    fetchTeacherAccessConfig(),
    fetchOwnUserProfile(current.localId, token),
  ]);
  const stored = loadStoredProfile(current.localId);
  const access = resolveEffectiveAccess({
    uid: current.localId,
    email: current.email,
    emailVerified: current.emailVerified,
    accountType,
    teacherAccess,
  });

  const school = extra?.school?.trim() || stored.school || remoteProfile?.school || undefined;
  const grade = extra?.grade?.trim() || stored.grade || remoteProfile?.grade || undefined;
  const teachingRole = extra?.teachingRole?.trim() || stored.teachingRole || remoteProfile?.teachingRole || undefined;
  const cleanName = storedValue('cmc-student-name') || stored.displayName || remoteProfile?.displayName || '';

  try {
    localStorage.setItem('cmc-student-role', access.role);
    localStorage.setItem('cmc-account-type', access.accountType);
    localStorage.setItem('cmc-teacher-verified', access.isVerifiedTeacher ? '1' : '0');
    localStorage.setItem(
      profileKey(current.localId),
      JSON.stringify({
        displayName: cleanName || undefined,
        school,
        grade,
        role: access.role,
        accountType: access.accountType,
        accountTypeConfirmed: true,
        teacherVerified: access.isVerifiedTeacher,
        teachingRole,
      }),
    );
  } catch { /* best-effort */ }

  await upsertUserProfileDoc({
    uid: current.localId,
    idToken: token,
    email: current.email,
    displayName: cleanName || undefined,
    accountType: access.accountType,
    emailVerified: current.emailVerified,
    school,
    grade,
    teachingRole,
    isNewSignup: !remoteProfile,
  });

  if (access.isVerifiedTeacher && !access.isAdmin) {
    void ensureTeacherAllowlist(current.localId, current.email, cleanName, token);
  }

  try { window.dispatchEvent(new CustomEvent('cmc-auth-changed')); } catch { /* non-DOM */ }
  return restoreSession();
}

export async function sendEmailVerification(idToken: string): Promise<void> {
  if (!API_KEY) throw new Error('Firebase is not configured. Set VITE_FIREBASE_API_KEY.');
  const url = `${BASE}/accounts:sendOobCode?key=${API_KEY}`;
  // Use Firebase's configured action handler instead of a per-deployment
  // continue URL. A continue URL must be allowlisted in Firebase Auth; when
  // a deployed host is missing from that list Firebase rejects the request,
  // and the previous signup flows silently swallowed that failure.
  const body: Record<string, unknown> = { requestType: 'VERIFY_EMAIL', idToken };
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw toAuthError(data);
  }
}

export async function sendPasswordReset(email: string): Promise<void> {
  if (!API_KEY) {
    throw new Error('Firebase is not configured. Set VITE_FIREBASE_API_KEY.');
  }
  const url = `${BASE}/accounts:sendOobCode?key=${API_KEY}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ requestType: 'PASSWORD_RESET', email }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw toAuthError(data);
  }
}

interface StoredProfile {
  displayName?: string;
  school?: string;
  grade?: string;
  role?: string;
  accountType?: AccountType;
  accountTypeConfirmed?: boolean;
  teacherVerified?: boolean;
  teachingRole?: string;
}

/** True when the given uid carries the site-owner admin grant. */
export function isAdminUid(uid?: string | null): boolean {
  return checkIsAdminUid(uid);
}

/**
 * Coarse role guess from the email domain (TLD-anchored education domains
 * only — *.edu, *.edu.<2-letter country>, *.ac.<2-letter country>).
 *
 * PRE-FILTER ONLY: automatic teacher verification additionally requires the
 * address to sit on the school's own domain (see isEmailDomainAllowed /
 * resolveEffectiveAccess) — a harvard.edu address is a pending teacher, not a
 * verified one. Mirrors isCmcTeacher() in firestore.rules; keep in sync.
 */
export function detectRoleFromEmail(email: string): 'teacher' | 'student' {
  return isEduEmailDomain(email) ? 'teacher' : 'student';
}

/** Check whether an email is acceptable for a teacher signup. */
export function isTeacherEmail(email: string): boolean {
  return detectRoleFromEmail(email) === 'teacher';
}

function profileKey(localId: string): string {
  return `cmc-profile:${localId}`;
}

function loadStoredProfile(localId: string): StoredProfile {
  try {
    const raw = localStorage.getItem(profileKey(localId));
    return raw ? (JSON.parse(raw) as StoredProfile) : {};
  } catch {
    return {};
  }
}

function persistSession(session: FirebaseSession, profile: StoredProfile): void {
  try {
    const access = resolveEffectiveAccess({
      uid: session.localId,
      email: session.email,
      emailVerified: session.emailVerified,
      accountType: isAccountType(profile.accountType) ? profile.accountType : null,
      teacherAccess: readCachedTeacherAccess(),
    });
    const role = access.role;
    localStorage.setItem('cmc-student-token', session.idToken);
    // An email is NEVER a display name (Gmail/Google sign-ins can return an
    // empty displayName — supervised child accounts, Workspace directory
    // privacy). When no real name is known we store ''.
    localStorage.setItem(
      'cmc-student-name',
      session.displayName || profile.displayName || '',
    );
    localStorage.setItem('cmc-student-uid', session.localId);
    localStorage.setItem('cmc-student-email', session.email);
    localStorage.setItem('cmc-student-role', role);
    localStorage.setItem('cmc-account-type', access.accountType);
    localStorage.setItem('cmc-teacher-verified', access.isVerifiedTeacher ? '1' : '0');
    localStorage.setItem('cmc-student-token-expires', String(session.expiresAt));
    localStorage.setItem('cmc-student-verified', session.emailVerified ? '1' : '0');
    // Keep the refresh token so expired ID tokens can be silently renewed
    // (refreshIdToken) without asking the user to sign in again.
    localStorage.setItem('cmc-student-refresh-token', session.refreshToken);
    localStorage.setItem(
      profileKey(session.localId),
      JSON.stringify({
        displayName: profile.displayName || session.displayName || undefined,
        school: profile.school,
        grade: profile.grade,
        role,
        accountType: access.accountType,
        accountTypeConfirmed: profile.accountTypeConfirmed ?? isAccountType(profile.accountType),
        teacherVerified: access.isVerifiedTeacher,
        teachingRole: profile.teachingRole,
      }),
    );
  } catch {
    /* localStorage might be unavailable (private mode) — best-effort only */
  }
}

// ── Token refresh (securetoken grant) ──────────────────────────────
// Firebase ID tokens live ~1 hour. The refresh token returned at sign-in
// can mint fresh ID tokens for months. Without this, every worksheet
// submission silently fails once the stored token ages out.

/** localStorage read that never throws (private mode / disabled storage). */
function storedValue(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Exchange the stored refresh token for a fresh ID token. Updates
 *  localStorage (token, expiry, rotated refresh token) and dispatches
 *  `cmc-auth-changed`. Returns the new ID token, or null on failure. */
export async function refreshIdToken(): Promise<string | null> {
  const refreshToken = storedValue('cmc-student-refresh-token');
  if (!refreshToken || !API_KEY) return null;
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : null;
  try {
    const res = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(refreshToken)}`,
      ...(ctrl ? { signal: ctrl.signal } : {}),
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (!data?.id_token) return null;
    try {
      const expiresInMs = (Number(data.expires_in) || 3600) * 1000;
      localStorage.setItem('cmc-student-token', data.id_token);
      // Mark expiry 1 minute early so getValidIdToken refreshes preemptively.
      localStorage.setItem('cmc-student-token-expires', String(Date.now() + expiresInMs - 60_000));
      if (data.refresh_token) localStorage.setItem('cmc-student-refresh-token', data.refresh_token);
      const verifiedClaim = tokenHasVerifiedEmail(data.id_token as string);
      localStorage.setItem('cmc-student-verified', verifiedClaim ? '1' : '0');
    } catch { /* best-effort */ }
    try { window.dispatchEvent(new CustomEvent('cmc-auth-changed')); } catch { /* non-DOM */ }
    return data.id_token as string;
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface ValidIdTokenOptions {
  /** When the REST mirror is absent/expired and cannot refresh, consult the
   *  live Firebase SDK session (Google popup / dashboard sign-in) for a
   *  forced-fresh token before giving up. Default true — a user who IS
   *  signed in must never be told to "sign in" because a localStorage
   *  mirror went stale underneath them. */
  sdkFallback?: boolean;
  /** Keep the persisted session even when the token turns out unverified.
   *  Callers that classify the failure themselves (e.g. the homework share
   *  switch, which shows a precise "verify your email" message) pass true
   *  so pressing the button never silently signs the user out. Default
   *  false — the historic behaviour (unverified sessions must not
   *  authenticate writes anywhere on the site). */
  keepSessionOnUnverified?: boolean;
}

/** Returns a currently-valid ID token — the stored one when it still has
 *  >5 minutes of life, otherwise a refreshed one (with a final fallback to
 *  the live SDK session). Null when there is no recoverable session or the
 *  account's email is not verified — unverified sessions must not
 *  authenticate writes anywhere on the site. */
export async function getValidIdToken(opts: ValidIdTokenOptions = {}): Promise<string | null> {
  const { sdkFallback = true, keepSessionOnUnverified = false } = opts;
  const token = storedValue('cmc-student-token');
  const expiresAt = Number(storedValue('cmc-student-token-expires') || '0');
  let current = token && expiresAt > Date.now() + 5 * 60_000 ? token : await refreshIdToken();
  if (!current && sdkFallback) current = await sdkFallbackIdToken();
  if (!current) return null;
  if (tokenEmailVerified(current) === false && !tokenHasLegacyEmailVerification(current)) {
    const legacyGranted = await requestLegacyEmailClaim(current);
    if (legacyGranted) current = await refreshIdToken();
  }
  // Preserve the historic fallback for undecodable/test tokens; Firestore
  // still validates the Firebase signature and will reject an invalid token.
  if (!current || (tokenEmailVerified(current) === false && !tokenHasLegacyEmailVerification(current))) {
    if (!keepSessionOnUnverified) clearPersistedSession();
    return null;
  }
  return current;
}

/** Last-resort token recovery: the Firebase SDK may still hold a live
 *  session (Google popup sign-in, dashboard listeners) even when the REST
 *  mirror in localStorage is missing, expired, or lost its refresh token —
 *  asking the SDK for a forced-fresh token revives the mirror so teacher
 *  switches and worksheet submissions keep working without a re sign-in.
 *  Restores the session fields a static page needs (uid/email/role/name)
 *  if the mirror lost them. Returns null when there is no live SDK user. */
async function sdkFallbackIdToken(): Promise<string | null> {
  try {
    const { getFirebaseAuth } = await import('./firebase');
    const auth = await getFirebaseAuth();
    if (!auth) return null;
    // On a fresh page load (e.g. bouncing from a static homework gate),
    // auth.currentUser stays null until IndexedDB persistence hydrates.
    if (!auth.currentUser && typeof auth.authStateReady === 'function') {
      await Promise.race([
        auth.authStateReady(),
        new Promise<void>((resolve) => setTimeout(resolve, 3500)),
      ]);
    }
    const user = auth.currentUser;
    if (!user) return null;
    let idToken = await user.getIdToken(true);
    if (!idToken) return null;
    if (!tokenHasVerifiedEmail(idToken) && await requestLegacyEmailClaim(idToken)) {
      idToken = await user.getIdToken(true);
    }
    const claims = decodeIdTokenClaims(idToken);
    const expSec = typeof claims.exp === 'number' ? claims.exp : Math.floor(Date.now() / 1000) + 3600;
    try {
      // Refresh the mirror, but never DOWNGRADE identity fields the REST
      // path still holds (the SDK user is the same account — bridgeToSdk
      // guarantees that in the flows that mint SDK sessions).
      localStorage.setItem('cmc-student-token', idToken);
      localStorage.setItem('cmc-student-token-expires', String(expSec * 1000 - 60_000));
      localStorage.setItem('cmc-student-verified', tokenHasVerifiedEmail(idToken) ? '1' : '0');
      if (user.refreshToken) localStorage.setItem('cmc-student-refresh-token', user.refreshToken);
      if (!localStorage.getItem('cmc-student-uid') && user.uid) localStorage.setItem('cmc-student-uid', user.uid);
      if (!localStorage.getItem('cmc-student-email') && user.email) localStorage.setItem('cmc-student-email', user.email);
      if (!localStorage.getItem('cmc-student-name')) localStorage.setItem('cmc-student-name', user.displayName || user.email || '');
      if (!localStorage.getItem('cmc-student-role')) {
        localStorage.setItem('cmc-student-role', isAdminUid(user.uid) ? 'teacher' : detectRoleFromEmail(user.email || ''));
      }
    } catch { /* best-effort */ }
    try { window.dispatchEvent(new CustomEvent('cmc-auth-changed')); } catch { /* non-DOM */ }
    return idToken;
  } catch {
    return null;
  }
}

/** Boot-time session self-heal: silently refresh an expired/near-expiry
 *  token so worksheet submissions keep working without re sign-in. Restored
 *  pre-cutoff accounts are resolved through the trusted Auth-metadata check;
 *  any other unverified session is dropped. */
export async function ensureFreshSession(): Promise<RestoredSession | null> {
  const session = restoreSession();
  if (!session) return null;
  const expiresAt = Number(storedValue('cmc-student-token-expires') || '0');
  if (expiresAt <= Date.now() + 5 * 60_000) {
    const refreshed = await refreshIdToken();
    if (!refreshed) await sdkFallbackIdToken();
  }
  let current = restoreSession() ?? session;
  if (!current.emailVerified) {
    const granted = await requestLegacyEmailClaim(current.idToken);
    if (granted) {
      await refreshIdToken();
      current = restoreSession() ?? current;
    }
  }
  if (!current.emailVerified) {
    clearPersistedSession();
    return null;
  }
  return current;
}

// ── SDK session mirror ────────────────────────────────────────────
// The REST session (localStorage) and the SDK auth state are two separate
// worlds. These bridges keep them aligned so both halves of the app —
// static worksheet POSTs (localStorage token) and dashboard realtime
// listeners (SDK auth) — always see the same signed-in user.

function bridgeToSdk(email: string, password: string): void {
  void import('./firebase').then(async ({ getFirebaseAuth }) => {
    const auth = await getFirebaseAuth();
    if (!auth) return;
    const { signInWithEmailAndPassword } = await import('firebase/auth');
    await signInWithEmailAndPassword(auth, email, password);
  }).catch(() => {
    /* silent — the SDK session is a best-effort mirror of the REST one */
  });
}

function signOutSdk(): void {
  void import('./firebase').then(async ({ getFirebaseAuth }) => {
    const auth = await getFirebaseAuth();
    if (!auth) return;
    const { signOut } = await import('firebase/auth');
    await signOut(auth);
  }).catch(() => { /* silent */ });
}

export function clearPersistedSession(): void {
  try {
    const uid = localStorage.getItem('cmc-student-uid');
    localStorage.removeItem('cmc-student-token');
    localStorage.removeItem('cmc-student-name');
    localStorage.removeItem('cmc-student-uid');
    localStorage.removeItem('cmc-student-email');
    localStorage.removeItem('cmc-student-role');
    localStorage.removeItem('cmc-student-token-expires');
    localStorage.removeItem('cmc-student-verified');
    localStorage.removeItem('cmc-student-refresh-token');
    localStorage.removeItem('cmc-account-type');
    localStorage.removeItem('cmc-teacher-verified');
    if (uid) localStorage.removeItem(profileKey(uid));
  } catch {
    /* noop */
  }
  // Keep the SDK auth state in sync — a lingering SDK session would make
  // the dashboard still show the user after the REST session is gone.
  signOutSdk();
  try { window.dispatchEvent(new CustomEvent('cmc-auth-changed')); } catch { /* non-DOM */ }
}

export interface RestoredSession {
  idToken: string;
  localId: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  isExpired: boolean;
  /** Effective gating role: 'teacher' only for verified teachers + admins. */
  role: 'teacher' | 'student';
  /** Self-identified category ('student' | 'teacher' | 'user'). */
  accountType: AccountType;
  /** Whether the account holds verified teacher (or admin) privileges. */
  teacherVerified: boolean;
  /** Selected 'teacher' but still awaiting a verified school address (name@aii.edu.kh) or admin approval. */
  isPendingTeacher: boolean;
  /** Admin revoked teacher access for this uid. */
  isRevokedTeacher: boolean;
  /** Site owner / admin grant. */
  isAdmin: boolean;
  /** True when the account has never recorded its type (legacy / Google
   *  sign-in) and the UI should ask Student / Teacher / User. */
  needsAccountTypePrompt: boolean;
}

/** Decode the `email_verified` claim from a Firebase ID token (JWT) with
 *  no network call. Null when the claim can't be read — callers then fall
 *  back to the locally stored flag. The claim is minted by the server, so
 *  a freshly refreshed token always reflects current verification state. */
export function tokenEmailVerified(idToken: string): boolean | null {
  try {
    const payload = idToken.split('.')[1] || '';
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64).split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    const claim = (JSON.parse(json) as { email_verified?: boolean }).email_verified;
    return typeof claim === 'boolean' ? claim : null;
  } catch {
    return null;
  }
}

/** Read the server-minted grandfathering claim. */
export function tokenHasLegacyEmailVerification(idToken: string): boolean {
  try {
    const payload = idToken.split('.')[1] || '';
    const b64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(
      atob(b64).split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''),
    );
    const claims = JSON.parse(json) as { legacy_email_verified?: boolean; legacy_email_revoked?: boolean };
    return claims.legacy_email_verified === true && claims.legacy_email_revoked !== true;
  } catch {
    return false;
  }
}

export function tokenHasVerifiedEmail(idToken: string): boolean {
  return tokenEmailVerified(idToken) === true || tokenHasLegacyEmailVerification(idToken);
}

/** Ask the trusted endpoint to classify an authenticated account by its
 *  Firebase Auth creation metadata. The request is deliberately safe to fail:
 *  new accounts remain subject to the normal verification requirement. */
export async function requestLegacyEmailClaim(idToken: string): Promise<boolean> {
  if (!idToken) return false;
  try {
    const response = await fetch(
      `https://us-central1-${FIREBASE_PROJECT_ID}.cloudfunctions.net/resolveLegacyEmailVerification`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'application/json' },
        body: '{}',
      },
    );
    if (!response.ok) return false;
    const result = await response.json().catch(() => null) as { legacyEmailVerified?: unknown } | null;
    return result?.legacyEmailVerified === true;
  } catch {
    return false;
  }
}

/** For REST-auth sessions, refresh once after the server has set the claim so
 *  Firestore receives it in the ID token (not merely in client state). */
async function refreshLegacyEmailSession(session: FirebaseSession): Promise<FirebaseSession> {
  if (session.emailVerified || tokenHasLegacyEmailVerification(session.idToken)) return session;
  const granted = await requestLegacyEmailClaim(session.idToken);
  if (!granted || !API_KEY) return session;
  try {
    const response = await fetch(`https://securetoken.googleapis.com/v1/token?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(session.refreshToken)}`,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || typeof data?.id_token !== 'string' || !tokenHasLegacyEmailVerification(data.id_token)) return session;
    const expiresIn = Number(data.expires_in) || 3600;
    return {
      ...session,
      idToken: data.id_token,
      refreshToken: typeof data.refresh_token === 'string' ? data.refresh_token : session.refreshToken,
      emailVerified: true,
      expiresIn,
      expiresAt: Date.now() + expiresIn * 1000,
    };
  } catch {
    return session;
  }
}

export function restoreSession(): RestoredSession | null {
  try {
    // Boot-time self-heal: sessions created before the no-email-as-name fix
    // may still carry "mam.ry@aii.edu.kh" as the display name — rewrite it
    // to the friendly form once, in place. Idempotent, cheap regex check.
    selfHealStoredStudentName();
    const idToken = localStorage.getItem('cmc-student-token');
    if (!idToken) return null;
    const localId = localStorage.getItem('cmc-student-uid') || '';
    const email = localStorage.getItem('cmc-student-email') || '';
    // restoreSession feeds UI badges/greetings — the email fallback here is
    // identification-only and never flows into submissions (submitScore and
    // the worksheet blocks read cmc-student-name directly, which the heal
    // above keeps email-free).
    const displayName = localStorage.getItem('cmc-student-name') || email;
    // The server-minted token claim is authoritative (a token refreshed
    // after clicking the verification link flips to true); the localStorage
    // flag is only a fallback for tokens we can't decode.
    const claimedVerified = tokenEmailVerified(idToken);
    const emailVerified = tokenHasLegacyEmailVerification(idToken)
      || (claimedVerified ?? localStorage.getItem('cmc-student-verified') === '1');
    const expiresAtRaw = localStorage.getItem('cmc-student-token-expires');
    const expiresAt = expiresAtRaw ? Number(expiresAtRaw) : 0;
    // Prefer the stored role; fall back to detecting from the email so the
    // session is correct even if the role was added in a later release.
    // Admin accounts always resolve to 'teacher' — this also upgrades an
    // ALREADY signed-in pre-grant session (stored role 'student') without
    // requiring a fresh sign-in.
    const storedRole = localStorage.getItem('cmc-student-role') as 'teacher' | 'student' | null;
    const rawType = localStorage.getItem('cmc-account-type');
    // A legacy session that predates the account-type prompt has no stored
    // type — `resolveEffectiveAccess` then falls back to the .edu heuristic.
    const storedType: AccountType | null = isAccountType(rawType) ? rawType : null;
    const access = resolveEffectiveAccess({
      uid: localId,
      email,
      emailVerified,
      accountType: storedType,
      teacherAccess: readCachedTeacherAccess(),
    });
    const role = access.role;
    // Keep the cached keys honest when a legacy/revoked session is restored.
    if (storedRole !== role) {
      try { localStorage.setItem('cmc-student-role', role); } catch { /* noop */ }
    }
    try {
      localStorage.setItem('cmc-account-type', access.accountType);
      localStorage.setItem('cmc-teacher-verified', access.isVerifiedTeacher ? '1' : '0');
    } catch { /* noop */ }
    return {
      idToken,
      localId,
      email,
      displayName,
      emailVerified,
      isExpired: expiresAt > 0 && Date.now() >= expiresAt,
      role,
      accountType: access.accountType,
      teacherVerified: access.isVerifiedTeacher,
      isPendingTeacher: access.isPendingTeacher,
      isRevokedTeacher: access.isRevokedTeacher,
      isAdmin: access.isAdmin,
      needsAccountTypePrompt: access.needsAccountTypePrompt,
    };
  } catch {
    return null;
  }
}

/** Normalize a fresh (in-memory) FirebaseSession into the persisted-session
 *  shape shared by the hook and the auth modal. */
export function toRestoredSession(session: FirebaseSession): RestoredSession {
  const access = resolveEffectiveAccess({
    uid: session.localId,
    email: session.email,
    emailVerified: session.emailVerified,
    accountType: session.accountType ?? null,
    teacherAccess: readCachedTeacherAccess(),
  });
  return {
    idToken: session.idToken,
    localId: session.localId,
    email: session.email,
    displayName: session.displayName || session.email,
    emailVerified: session.emailVerified,
    isExpired: session.expiresAt > 0 && Date.now() >= session.expiresAt,
    role: access.role,
    accountType: access.accountType,
    teacherVerified: access.isVerifiedTeacher,
    isPendingTeacher: access.isPendingTeacher,
    isRevokedTeacher: access.isRevokedTeacher,
    isAdmin: access.isAdmin,
    needsAccountTypePrompt: (session.needsAccountTypePrompt ?? false) || access.needsAccountTypePrompt,
  };
}

export function getProjectId(): string {
  return FIREBASE_PROJECT_ID;
}
