import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { MAX_SINGLE_REWARD, rewardForVerifiedCompletion, validWalletBalance } = require('../../functions/lib/starDust.cjs') as {
  MAX_SINGLE_REWARD: number;
  rewardForVerifiedCompletion: (completion: unknown, policy: unknown) => null | { amount: number; activityType: string; activityId: string; policyVersion: string };
  validWalletBalance: (value: unknown) => boolean;
};
const rules = readFileSync('firestore.rules', 'utf8');
const walletRules = rules.slice(rules.indexOf('match /star_dust_accounts/{uid}'), rules.indexOf('match /students/{uid}'));
const fn = readFileSync('functions/index.js', 'utf8');

describe('Star Dust wallet foundation', () => {
  it('keeps minting off until a policy and a server-verified receipt exist', () => {
    const receipt = { status: 'verified', activityType: 'learning-game', activityId: 'sound-match', verificationVersion: 'v1' };
    expect(rewardForVerifiedCompletion(receipt, undefined)).toBeNull();
    expect(rewardForVerifiedCompletion(receipt, { enabled: false, gameAmount: 3 })).toBeNull();
    expect(rewardForVerifiedCompletion({ ...receipt, status: 'pending' }, { enabled: true, gameAmount: 3 })).toBeNull();
    expect(rewardForVerifiedCompletion(receipt, { enabled: true })).toBeNull();
  });

  it('accepts configured fixed integer awards for allowed verified activity types only', () => {
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'learning-game', activityId: 'sound-match', verificationVersion: 'v1' },
      { enabled: true, gameAmount: 7, version: 'launch-1' },
    )).toEqual({ amount: 7, activityType: 'learning-game', activityId: 'sound-match', policyVersion: 'launch-1' });
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'assignment', activityId: 'res-1', verificationVersion: 'v1' },
      { enabled: true, assignmentAmount: 4 },
    )?.amount).toBe(4);
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'game', activityId: 'game1', verificationVersion: 'v1' },
      { enabled: true, gameAmount: 7 },
    )).toBeNull();
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'assignment', activityId: '../bad', verificationVersion: 'v1' },
      { enabled: true, assignmentAmount: 7 },
    )).toBeNull();
  });

  it('bounds rewards and wallet totals to safe non-negative integers', () => {
    expect(MAX_SINGLE_REWARD).toBe(10000);
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'assignment', activityId: 'res-1', verificationVersion: 'v1' },
      { enabled: true, assignmentAmount: 1.5 },
    )).toBeNull();
    expect(rewardForVerifiedCompletion(
      { status: 'verified', activityType: 'assignment', activityId: 'res-1', verificationVersion: 'v1' },
      { enabled: true, assignmentAmount: MAX_SINGLE_REWARD + 1 },
    )).toBeNull();
    expect(validWalletBalance(0)).toBe(true);
    expect(validWalletBalance(Number.MAX_SAFE_INTEGER)).toBe(true);
    expect(validWalletBalance(-1)).toBe(false);
    expect(validWalletBalance(2.2)).toBe(false);
  });

  it('keeps balances owner-readable but client writes and completion receipts server-only', () => {
    expect(walletRules).toContain('allow get: if isVerifiedUser() && request.auth.uid == uid;');
    expect(walletRules).toContain('allow create, update, delete: if false;');
    expect(walletRules).toContain('allow create, update, delete: if false;');
    expect(walletRules).toContain('allow read, write: if false;');
    expect(fn).toContain("verified_activity_completions/{uid}/activities/{completionId}");
    expect(fn).toContain('transaction.create(ledgerRef');
    expect(fn).toContain('if (ledgerSnap.exists) return;');
    expect(fn).toContain("db.doc('star_dust_config/current').get()");
  });
});
