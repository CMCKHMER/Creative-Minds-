// @vitest-environment jsdom
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthCredential, User, UserCredential } from 'firebase/auth';

const sdk = vi.hoisted(() => ({
  getFirebaseAuth: vi.fn(),
  credentialFromError: vi.fn(),
  getAdditionalUserInfo: vi.fn(),
  getRedirectResult: vi.fn(),
  linkWithCredential: vi.fn(),
  sendEmailVerification: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: vi.fn(),
  signInWithRedirect: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    static credentialFromError = sdk.credentialFromError;
    setCustomParameters() { /* provider configuration is irrelevant to these tests */ }
    addScope() { /* provider configuration is irrelevant to these tests */ }
  }
  return {
    GoogleAuthProvider,
    getAdditionalUserInfo: sdk.getAdditionalUserInfo,
    getRedirectResult: sdk.getRedirectResult,
    linkWithCredential: sdk.linkWithCredential,
    sendEmailVerification: sdk.sendEmailVerification,
    signInWithEmailAndPassword: sdk.signInWithEmailAndPassword,
    signInWithPopup: sdk.signInWithPopup,
    signInWithRedirect: sdk.signInWithRedirect,
    signOut: sdk.signOut,
  };
});

vi.mock('../lib/firebase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/firebase')>();
  return { ...actual, getFirebaseAuth: sdk.getFirebaseAuth };
});

import {
  completeGoogleRedirect,
  getPendingGoogleRedirect,
  linkGoogleAccountWithPassword,
  signInWithGoogle,
  startGoogleRedirect,
} from '../lib/firebaseAuth';

const REDIRECT_KEY = 'cmc-google-redirect-state';
const auth = { currentUser: null };

function fakeJwt(payload: Record<string, unknown>): string {
  const encode = (value: Record<string, unknown>) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

function verifiedToken(email = 'person@example.com'): string {
  return fakeJwt({
    email,
    email_verified: true,
    exp: Math.floor(Date.now() / 1000) + 3600,
  });
}

function userWithToken(token: string, email = 'person@example.com', uid = 'firebase-uid'): User {
  return {
    uid,
    email,
    displayName: 'CMC Member',
    refreshToken: 'refresh-token',
    providerData: [{ email }],
    getIdToken: vi.fn().mockResolvedValue(token),
    reload: vi.fn().mockResolvedValue(undefined),
  } as unknown as User;
}

function setPendingRedirect(returnUrl: string | null = '#games'): void {
  sessionStorage.setItem(REDIRECT_KEY, JSON.stringify({
    accountType: null,
    returnUrl,
    createdAt: Date.now(),
  }));
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.location.hash = '';
  vi.clearAllMocks();
  sdk.getFirebaseAuth.mockResolvedValue(auth);
  sdk.credentialFromError.mockReturnValue(null);
  sdk.getAdditionalUserInfo.mockReturnValue({ profile: {}, isNewUser: false });
  sdk.signOut.mockResolvedValue(undefined);
  sdk.sendEmailVerification.mockResolvedValue(undefined);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: false,
    status: 404,
    json: async () => ({}),
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Google popup sign-in', () => {
  it('creates a verified session for a new Google account without redirecting', async () => {
    const token = verifiedToken('new-member@example.com');
    const user = userWithToken(token, 'new-member@example.com', 'google-uid');
    sdk.signInWithPopup.mockResolvedValue({ user } as UserCredential);
    sdk.getAdditionalUserInfo.mockReturnValue({
      profile: { email: 'new-member@example.com' },
      isNewUser: true,
    });

    const session = await signInWithGoogle('student');

    expect(sdk.signInWithPopup).toHaveBeenCalledOnce();
    expect(sdk.signInWithPopup.mock.calls[0][0]).toBe(auth);
    expect(sdk.signInWithRedirect).not.toHaveBeenCalled();
    expect(session).toMatchObject({
      localId: 'google-uid',
      email: 'new-member@example.com',
      emailVerified: true,
      accountType: 'student',
    });
    expect(localStorage.getItem('cmc-student-token')).toBe(token);
  });

  it('keeps the Google credential for verified-password account linking', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    const firebaseError = Object.assign(new Error('conflict'), {
      code: 'auth/account-exists-with-different-credential',
      customData: { email: 'owner@example.com' },
    });
    sdk.signInWithPopup.mockRejectedValue(firebaseError);
    sdk.credentialFromError.mockReturnValue(credential);

    await expect(signInWithGoogle()).rejects.toMatchObject({
      code: 'auth/account-exists-with-different-credential',
      credential,
      email: 'owner@example.com',
    });
    expect(sdk.credentialFromError).toHaveBeenCalledWith(firebaseError);
    expect(sdk.signInWithRedirect).not.toHaveBeenCalled();
  });
});

describe('Google redirect handoff', () => {
  it('stores only non-sensitive return metadata and expires stale state', async () => {
    sdk.signInWithRedirect.mockResolvedValue(undefined);

    await startGoogleRedirect('teacher', '/Creative-Minds-/#teacher-tools');

    const raw = sessionStorage.getItem(REDIRECT_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw || '{}')).toMatchObject({
      accountType: 'teacher',
      returnUrl: '/Creative-Minds-/#teacher-tools',
    });
    expect(raw).not.toMatch(/password|credential|token/i);
    expect(getPendingGoogleRedirect()?.accountType).toBe('teacher');
    expect(sdk.signInWithRedirect).toHaveBeenCalledOnce();

    sessionStorage.setItem(REDIRECT_KEY, JSON.stringify({
      accountType: null,
      returnUrl: '#games',
      createdAt: Date.now() - 16 * 60 * 1000,
    }));
    expect(getPendingGoogleRedirect()).toBeNull();
    expect(sessionStorage.getItem(REDIRECT_KEY)).toBeNull();
  });

  it('returns a verified redirect session and clears the one-shot handoff', async () => {
    setPendingRedirect('#games');
    const token = verifiedToken('new-member@example.com');
    const user = userWithToken(token, 'new-member@example.com', 'google-uid');
    sdk.getRedirectResult.mockResolvedValue({ user } as UserCredential);
    sdk.getAdditionalUserInfo.mockReturnValue({
      profile: { email: 'new-member@example.com' },
      isNewUser: true,
    });

    const result = await completeGoogleRedirect();

    expect(result?.session).toMatchObject({
      localId: 'google-uid',
      email: 'new-member@example.com',
      emailVerified: true,
    });
    expect(result?.returnUrl).toBe('#games');
    expect(sessionStorage.getItem(REDIRECT_KEY)).toBeNull();
    expect(localStorage.getItem('cmc-student-token')).toBe(token);
  });

  it('keeps an account-conflict credential in memory for password confirmation', async () => {
    setPendingRedirect('/Creative-Minds-/#games');
    const credential = { providerId: 'google.com' } as AuthCredential;
    const firebaseError = Object.assign(new Error('conflict'), {
      code: 'auth/account-exists-with-different-credential',
      customData: { email: 'owner@example.com' },
    });
    sdk.getRedirectResult.mockRejectedValue(firebaseError);
    sdk.credentialFromError.mockReturnValue(credential);

    await expect(completeGoogleRedirect()).rejects.toMatchObject({
      code: 'auth/account-exists-with-different-credential',
      credential,
      email: 'owner@example.com',
      returnUrl: '/Creative-Minds-/#games',
    });
    expect(sdk.credentialFromError).toHaveBeenCalledWith(firebaseError);
    expect(sessionStorage.getItem(REDIRECT_KEY)).toBeNull();
    expect(localStorage.getItem('cmc-student-token')).toBeNull();
  });
});

describe('password-confirmed Google linking', () => {
  it('does not attempt to link when the existing account password is wrong', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    sdk.signInWithEmailAndPassword.mockRejectedValue(Object.assign(new Error('bad password'), {
      code: 'auth/invalid-credential',
    }));

    await expect(linkGoogleAccountWithPassword(
      'owner@example.com',
      'wrong-password',
      credential,
    )).rejects.toMatchObject({ code: 'INVALID_LOGIN_CREDENTIALS' });

    expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      'owner@example.com',
      'wrong-password',
    );
    expect(sdk.linkWithCredential).not.toHaveBeenCalled();
    expect(localStorage.getItem('cmc-student-token')).toBeNull();
  });

  it('links only after password sign-in and persists the verified linked session', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    const linkedToken = verifiedToken('owner@example.com');
    const passwordUser = userWithToken(linkedToken, 'owner@example.com', 'owner-uid');
    const linkedUser = userWithToken(linkedToken, 'owner@example.com', 'owner-uid');
    sdk.signInWithEmailAndPassword.mockResolvedValue({ user: passwordUser } as UserCredential);
    sdk.linkWithCredential.mockResolvedValue({ user: linkedUser } as UserCredential);

    const session = await linkGoogleAccountWithPassword(
      ' Owner@Example.com ',
      'correct-password',
      credential,
      'student',
    );

    expect(sdk.signInWithEmailAndPassword).toHaveBeenCalledWith(
      auth,
      'owner@example.com',
      'correct-password',
    );
    expect(sdk.linkWithCredential).toHaveBeenCalledWith(passwordUser, credential);
    expect(sdk.signInWithEmailAndPassword.mock.invocationCallOrder[0]).toBeLessThan(
      sdk.linkWithCredential.mock.invocationCallOrder[0],
    );
    expect(session).toMatchObject({ localId: 'owner-uid', email: 'owner@example.com', emailVerified: true });
    expect(localStorage.getItem('cmc-student-token')).toBe(linkedToken);
  });

  it('keeps the email-verification gate and signs out when linking leaves it unverified', async () => {
    const credential = { providerId: 'google.com' } as AuthCredential;
    const unverifiedToken = fakeJwt({
      email: 'owner@example.com',
      email_verified: false,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const passwordUser = userWithToken(unverifiedToken, 'owner@example.com', 'owner-uid');
    const linkedUser = userWithToken(unverifiedToken, 'owner@example.com', 'owner-uid');
    sdk.signInWithEmailAndPassword.mockResolvedValue({ user: passwordUser } as UserCredential);
    sdk.linkWithCredential.mockResolvedValue({ user: linkedUser } as UserCredential);

    await expect(linkGoogleAccountWithPassword(
      'owner@example.com',
      'correct-password',
      credential,
    )).rejects.toMatchObject({ code: 'EMAIL_NOT_VERIFIED' });

    expect(sdk.sendEmailVerification).toHaveBeenCalledWith(linkedUser);
    expect(sdk.signOut).toHaveBeenCalledWith(auth);
    expect(localStorage.getItem('cmc-student-token')).toBeNull();
  });
});
