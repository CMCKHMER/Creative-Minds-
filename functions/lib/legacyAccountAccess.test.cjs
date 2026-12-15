'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { LEGACY_ACCOUNT_CUTOFF, isEligibleLegacyAccount } = require('./legacyAccountAccess.cjs');

test('grandfathers only accounts created before mandatory email verification', () => {
  assert.equal(isEligibleLegacyAccount({
    metadata: { creationTime: '2026-10-25T14:31:08.999Z' },
  }), true);
  assert.equal(isEligibleLegacyAccount({
    metadata: { creationTime: new Date(LEGACY_ACCOUNT_CUTOFF).toISOString() },
  }), false);
  assert.equal(isEligibleLegacyAccount({
    metadata: { creationTime: '2026-10-25T14:31:10.000Z' },
  }), false);
});

test('fails closed for missing or malformed Auth metadata and disabled accounts', () => {
  assert.equal(isEligibleLegacyAccount(null), false);
  assert.equal(isEligibleLegacyAccount({ metadata: {} }), false);
  assert.equal(isEligibleLegacyAccount({ createdAt: '2020-01-01T00:00:00.000Z' }), false);
  assert.equal(isEligibleLegacyAccount({ metadata: { creationTime: 'not-a-date' } }), false);
  assert.equal(isEligibleLegacyAccount({
    disabled: true,
    metadata: { creationTime: '2020-01-01T00:00:00.000Z' },
  }), false);
  assert.equal(isEligibleLegacyAccount({
    customClaims: { legacy_email_revoked: true },
    metadata: { creationTime: '2020-01-01T00:00:00.000Z' },
  }), false);
});
