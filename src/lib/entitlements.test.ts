import { describe, expect, it } from 'vitest';
import { hasProAiAccess, resolveAiEntitlement } from './entitlements';
import { ADMIN_UIDS } from './userProfile';

const OWNER_UID = ADMIN_UIDS[0];

describe('resolveAiEntitlement — AI is Pro, owner-only for now', () => {
  it('lets the site owner in by uid', () => {
    expect(resolveAiEntitlement({ uid: OWNER_UID })).toEqual({ allowed: true, tier: 'owner' });
  });

  it('lets the site owner in by the session isAdmin flag', () => {
    expect(resolveAiEntitlement({ isAdmin: true })).toEqual({ allowed: true, tier: 'owner' });
  });

  it('locks students and signed-out visitors out', () => {
    expect(resolveAiEntitlement({ uid: 'a-student-uid' })).toEqual({ allowed: false, tier: 'free' });
    expect(resolveAiEntitlement({ uid: '' })).toEqual({ allowed: false, tier: 'free' });
    expect(resolveAiEntitlement({})).toEqual({ allowed: false, tier: 'free' });
    expect(resolveAiEntitlement()).toEqual({ allowed: false, tier: 'free' });
  });

  it('will grant paid Pro via the profile plan field when plans launch', () => {
    expect(resolveAiEntitlement({ uid: 'subscriber-uid', plan: 'pro' })).toEqual({
      allowed: true,
      tier: 'pro',
    });
    expect(resolveAiEntitlement({ uid: 'subscriber-uid', plan: 'PRO' }).allowed).toBe(true);
    expect(resolveAiEntitlement({ uid: 'subscriber-uid', plan: 'free' }).allowed).toBe(false);
  });

  it('matches the owner uid even with surrounding whitespace', () => {
    expect(resolveAiEntitlement({ uid: `  ${OWNER_UID}  ` }).allowed).toBe(true);
  });

  it('hasProAiAccess mirrors the resolver', () => {
    expect(hasProAiAccess({ uid: OWNER_UID })).toBe(true);
    expect(hasProAiAccess({ uid: 'nope' })).toBe(false);
    expect(hasProAiAccess()).toBe(false);
  });
});
