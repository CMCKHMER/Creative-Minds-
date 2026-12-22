'use strict';

const crypto = require('node:crypto');
const { DEFAULT_DRIVE_FOLDER_ID } = require('./writeCraftSubmission.cjs');

// The site owner is already identified by UID elsewhere in CMC. The Drive
// owner email is an identity allowlist entry, not an OAuth credential. Both
// can be overridden at deployment time without changing the client bundle.
const SITE_ADMIN_UID = '5iLvnjzmV8QY7WFZhyTq6PIgcI63';
const DEFAULT_DRIVE_OWNER_EMAIL = 'RyMam1976@gmail.com';

function normaliseEmail(value) {
  const email = String(value || '').trim().toLowerCase();
  if (!email || email.length > 254) return '';
  const parts = email.split('@');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return '';
  return email;
}

function inviteOwnerConfig(overrides = {}) {
  return {
    adminUid: String(overrides.adminUid || process.env.WRITE_CRAFT_ADMIN_UID || SITE_ADMIN_UID).trim(),
    driveOwnerEmail: normaliseEmail(
      overrides.driveOwnerEmail
      || process.env.WRITE_CRAFT_DRIVE_OWNER_EMAIL
      || DEFAULT_DRIVE_OWNER_EMAIL,
    ),
    adminEmail: normaliseEmail(overrides.adminEmail || process.env.WRITE_CRAFT_ADMIN_EMAIL || ''),
  };
}

/** Identity check only; Firebase must verify the caller's email first. */
function isQualifiedInviteOwner(caller, overrides = {}) {
  if (!caller || typeof caller !== 'object') return false;
  const config = inviteOwnerConfig(overrides);
  const uid = String(caller.uid || '').trim();
  const email = normaliseEmail(caller.email);
  return Boolean(
    (config.adminUid && uid === config.adminUid)
    || (config.driveOwnerEmail && email === config.driveOwnerEmail)
    || (config.adminEmail && email === config.adminEmail),
  );
}

function normaliseInviteToken(value) {
  const token = String(value || '').trim();
  if (token.length < 32 || token.length > 128 || !/^[A-Za-z0-9_-]+$/.test(token)) return '';
  return token;
}

function hashInviteToken(value) {
  const token = normaliseInviteToken(value);
  if (!token) {
    const error = new Error('Invalid WriteCraft invite token.');
    error.code = 'invite-invalid';
    throw error;
  }
  // Only the hash is stored in Firestore; the raw token stays in the URL.
  return crypto.createHash('sha256').update(token).digest('hex');
}

function newInviteToken() {
  return crypto.randomBytes(32).toString('base64url');
}

/**
 * A link is bound to one student CMC email. This prevents a forwarded link
 * from authorizing a different account and keeps random visitors locked out.
 */
function inviteRecordAllowsCaller(invite, caller, overrides = {}) {
  if (!invite || invite.active !== true) return false;
  if (invite.folderId !== DEFAULT_DRIVE_FOLDER_ID) return false;
  if (!isQualifiedInviteOwner({ uid: invite.ownerUid, email: invite.ownerEmail }, overrides)) return false;
  const invitedEmail = normaliseEmail(invite.studentEmail);
  const callerEmail = normaliseEmail(caller && caller.email);
  return Boolean(invitedEmail && callerEmail && invitedEmail === callerEmail);
}

async function findAllowedInvite({ token, caller, loadInvite, overrides = {} }) {
  const hash = hashInviteToken(token);
  const invite = await loadInvite(hash);
  return inviteRecordAllowsCaller(invite, caller, overrides) ? invite : null;
}

module.exports = {
  DEFAULT_DRIVE_OWNER_EMAIL,
  SITE_ADMIN_UID,
  normaliseEmail,
  inviteOwnerConfig,
  isQualifiedInviteOwner,
  normaliseInviteToken,
  hashInviteToken,
  newInviteToken,
  inviteRecordAllowsCaller,
  findAllowedInvite,
};
