'use strict';

// Firebase Auth `metadata.creationTime` is server-owned. Keep this cutoff at
// the exact commit that introduced mandatory email verification; never use
// users/{uid}.createdAt, which is client-written.
const LEGACY_ACCOUNT_CUTOFF = Date.parse('2026-10-25T14:31:09Z');

function isEligibleLegacyAccount(user) {
  if (!user || user.disabled === true || user.customClaims?.legacy_email_revoked === true) return false;
  const createdAt = Date.parse(user.metadata?.creationTime || '');
  return Number.isFinite(createdAt) && createdAt < LEGACY_ACCOUNT_CUTOFF;
}

module.exports = { LEGACY_ACCOUNT_CUTOFF, isEligibleLegacyAccount };
