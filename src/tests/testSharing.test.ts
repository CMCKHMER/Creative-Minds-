import { describe, expect, it } from 'vitest';
import type { RestoredSession } from '../lib/firebaseAuth';
import { canShareBiweeklyTests } from '../lib/testSharing';

function session(overrides: Partial<RestoredSession> = {}): RestoredSession {
  return {
    idToken: 'token',
    localId: 'teacher-1',
    email: 'teacher@aii.edu.kh',
    displayName: 'Teacher',
    emailVerified: true,
    isExpired: false,
    role: 'teacher',
    accountType: 'teacher',
    teacherVerified: true,
    isPendingTeacher: false,
    isRevokedTeacher: false,
    isAdmin: false,
    needsAccountTypePrompt: false,
    ...overrides,
  };
}

describe('Bi-Weekly sharing verification gate', () => {
  it('allows a current, explicitly verified teacher', () => {
    expect(canShareBiweeklyTests(session())).toBe(true);
  });

  it.each([
    { name: 'signed out', value: null },
    { name: 'student role', value: session({ role: 'student' }) },
    { name: 'pending teacher', value: session({ teacherVerified: false, isPendingTeacher: true }) },
    { name: 'revoked teacher', value: session({ teacherVerified: false, isRevokedTeacher: true }) },
    { name: 'unverified email', value: session({ emailVerified: false }) },
    { name: 'expired token', value: session({ isExpired: true }) },
    { name: 'missing token', value: session({ idToken: '' }) },
  ])('rejects $name', ({ value }) => {
    expect(canShareBiweeklyTests(value)).toBe(false);
  });

  it('does not confuse a self-declared role with the verified grant', () => {
    expect(canShareBiweeklyTests(session({ teacherVerified: false }))).toBe(false);
  });

  it('rejects contradictory verification flags and a missing UID', () => {
    expect(canShareBiweeklyTests(session({ isRevokedTeacher: true }))).toBe(false);
    expect(canShareBiweeklyTests(session({ teacherVerified: false, isPendingTeacher: true }))).toBe(false);
    expect(canShareBiweeklyTests(session({ localId: '' }))).toBe(false);
  });

  it('keeps the site admin grant available as a verified teacher', () => {
    expect(canShareBiweeklyTests(session({ isAdmin: true }))).toBe(true);
  });
});
