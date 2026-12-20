// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { User, UserCredential } from 'firebase/auth';

const mocks = vi.hoisted(() => ({
  getAuth: vi.fn(),
  popup: vi.fn(),
  fetchTeacherAccess: vi.fn(),
  upsertProfile: vi.fn(),
}));

vi.mock('firebase/auth', () => {
  class GoogleAuthProvider {
    setCustomParameters() { /* provider configuration is irrelevant here */ }
    addScope() { /* provider configuration is irrelevant here */ }
  }
  return {
    GoogleAuthProvider,
    signInWithPopup: mocks.popup,
  };
});

vi.mock('../lib/firebase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/firebase')>();
  return { ...actual, getFirebaseAuth: mocks.getAuth };
});

vi.mock('../lib/userProfile', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/userProfile')>();
  return {
    ...actual,
    fetchTeacherAccessConfig: mocks.fetchTeacherAccess,
    upsertUserProfileDoc: mocks.upsertProfile,
  };
});

import { studentGoogleSignIn } from '../lib/studentAuth';

function verifiedToken(email: string): string {
  const encode = (value: Record<string, unknown>) => Buffer.from(JSON.stringify(value)).toString('base64url');
  return `${encode({ alg: 'RS256', typ: 'JWT' })}.${encode({
    email,
    email_verified: true,
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}.signature`;
}

describe('studentGoogleSignIn', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    mocks.getAuth.mockResolvedValue({ currentUser: null });
    mocks.fetchTeacherAccess.mockResolvedValue({
      approvedUids: [],
      revokedUids: [],
      allowedEmailDomains: [],
    });
    mocks.upsertProfile.mockResolvedValue(undefined);
  });

  it('uses the shared popup and preserves the student session bridge', async () => {
    const email = 'existing-student@example.com';
    const token = verifiedToken(email);
    const user = {
      uid: 'existing-google-uid',
      email,
      displayName: 'Existing Student',
      refreshToken: 'refresh-token',
      getIdToken: vi.fn().mockResolvedValue(token),
    } as unknown as User;
    const credential = { user } as UserCredential;
    mocks.popup.mockResolvedValue(credential);

    await expect(studentGoogleSignIn('student')).resolves.toEqual({ ok: true });

    expect(mocks.popup).toHaveBeenCalledOnce();
    expect(localStorage.getItem('cmc-student-token')).toBe(token);
    expect(localStorage.getItem('cmc-student-uid')).toBe('existing-google-uid');
    expect(localStorage.getItem('cmc-account-type')).toBe('student');
    expect(localStorage.getItem('cmc-student-verified')).toBe('1');
  });
});
