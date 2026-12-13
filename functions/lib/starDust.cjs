'use strict';

const ACTIVITY_TYPES = new Set(['assignment', 'learning-game']);
const MAX_SINGLE_REWARD = 10000;

/**
 * A reward is minted only from a server-created, status=verified completion
 * and an enabled server policy. A missing or incomplete policy is a safe no-op.
 */
function rewardForVerifiedCompletion(completion, policy) {
  if (!completion || completion.status !== 'verified') return null;
  if (!policy || policy.enabled !== true) return null;
  if (!ACTIVITY_TYPES.has(completion.activityType)) return null;
  if (typeof completion.activityId !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(completion.activityId)) return null;
  if (typeof completion.verificationVersion !== 'string' || !completion.verificationVersion.trim()) return null;

  const field = completion.activityType === 'assignment' ? 'assignmentAmount' : 'gameAmount';
  const amount = policy[field];
  if (!Number.isSafeInteger(amount) || amount < 1 || amount > MAX_SINGLE_REWARD) return null;
  const policyVersion = typeof policy.version === 'string' && policy.version.trim() ? policy.version.trim().slice(0, 40) : 'unversioned';
  return {
    amount,
    activityType: completion.activityType,
    activityId: completion.activityId,
    policyVersion,
  };
}

function validWalletBalance(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

module.exports = { ACTIVITY_TYPES, MAX_SINGLE_REWARD, rewardForVerifiedCompletion, validWalletBalance };
