import { describe, expect, it } from 'vitest';
import { tokenHasVerifiedEmail, tokenHasLegacyEmailVerification } from '../lib/firebaseAuth';

function token(claims: Record<string, unknown>): string {
  const payload = btoa(JSON.stringify(claims)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `header.${payload}.signature`;
}

describe('trusted grandfathered email verification claims', () => {
  it('continues to accept the standard Firebase email_verified claim', () => {
    const idToken = token({ email_verified: true });
    expect(tokenHasVerifiedEmail(idToken)).toBe(true);
    expect(tokenHasLegacyEmailVerification(idToken)).toBe(false);
  });

  it('accepts only the server-minted legacy claim as an alternative', () => {
    const idToken = token({ email_verified: false, legacy_email_verified: true });
    expect(tokenHasVerifiedEmail(idToken)).toBe(true);
    expect(tokenHasLegacyEmailVerification(idToken)).toBe(true);
  });

  it('does not let an explicit legacy revocation be overridden by a stale claim', () => {
    const idToken = token({
      email_verified: false,
      legacy_email_verified: true,
      legacy_email_revoked: true,
    });
    expect(tokenHasVerifiedEmail(idToken)).toBe(false);
    expect(tokenHasLegacyEmailVerification(idToken)).toBe(false);
  });

  it('fails closed for unverified post-cutoff accounts and malformed tokens', () => {
    expect(tokenHasVerifiedEmail(token({ email_verified: false }))).toBe(false);
    expect(tokenHasVerifiedEmail('not-a-jwt')).toBe(false);
  });
});
