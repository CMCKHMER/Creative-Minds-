'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_DRIVE_OWNER_EMAIL,
  SITE_ADMIN_UID,
  normaliseEmail,
  isQualifiedInviteOwner,
  normaliseInviteToken,
  hashInviteToken,
  newInviteToken,
  normaliseInviteMode,
  inviteRecordAllowsCaller,
  findAllowedInvite,
} = require('./writeCraftInvite.cjs');
const { DEFAULT_DRIVE_FOLDER_ID } = require('./writeCraftSubmission.cjs');

const config = {
  adminUid: 'admin-uid',
  driveOwnerEmail: 'drive-owner@example.com',
  adminEmail: 'admin@example.com',
};
const caller = { uid: 'student-uid', email: 'Student@Example.com' };
const invite = {
  active: true,
  folderId: DEFAULT_DRIVE_FOLDER_ID,
  ownerUid: 'admin-uid',
  ownerEmail: 'admin@example.com',
  studentEmail: 'student@example.com',
};

test('email matching is normalized without accepting malformed addresses', () => {
  assert.equal(normaliseEmail('  Student@Example.COM '), 'student@example.com');
  assert.equal(normaliseEmail('not-an-email'), '');
  assert.equal(normaliseEmail('two@@example.com'), '');
  assert.equal(normaliseEmail(''), '');
});

test('only the site admin or configured Drive/admin owner can create invites', () => {
  assert.equal(isQualifiedInviteOwner({ uid: 'admin-uid', email: 'other@example.com' }, config), true);
  assert.equal(isQualifiedInviteOwner({ uid: 'other', email: 'Drive-Owner@Example.com' }, config), true);
  assert.equal(isQualifiedInviteOwner({ uid: 'other', email: 'admin@example.com' }, config), true);
  assert.equal(isQualifiedInviteOwner({ uid: 'other', email: 'random@example.com' }, config), false);
  assert.equal(isQualifiedInviteOwner(null, config), false);
  assert.equal(isQualifiedInviteOwner({ uid: SITE_ADMIN_UID, email: 'owner@example.com' }), true);
  assert.equal(isQualifiedInviteOwner({ uid: 'other', email: DEFAULT_DRIVE_OWNER_EMAIL }), true);
});

test('invite tokens are random, bounded, and stored only as hashes', () => {
  const token = newInviteToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.notEqual(token, newInviteToken());
  assert.equal(normaliseInviteToken(token), token);
  assert.equal(normaliseInviteToken('short'), '');
  assert.equal(normaliseInviteToken('not valid!'), '');
  const hash = hashInviteToken(token);
  assert.match(hash, /^[a-f0-9]{64}$/);
  assert.notEqual(hash, token);
  assert.throws(() => hashInviteToken('bad'), (error) => error.code === 'invite-invalid');
});

test('an invite authorizes only its active owner, folder, and invited student email', () => {
  assert.equal(inviteRecordAllowsCaller(invite, caller, config), true);
  assert.equal(inviteRecordAllowsCaller(invite, { ...caller, email: 'other@example.com' }, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...invite, active: false }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...invite, folderId: 'another-folder' }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...invite, ownerUid: 'random', ownerEmail: 'random@example.com' }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...invite, studentEmail: '' }, caller, config), false);
});

test('invite modes default to per-student and accept only an explicit class mode', () => {
  assert.equal(normaliseInviteMode('class'), 'class');
  assert.equal(normaliseInviteMode(' CLASS '), 'class');
  assert.equal(normaliseInviteMode('student'), 'student');
  assert.equal(normaliseInviteMode(''), 'student');
  assert.equal(normaliseInviteMode(undefined), 'student');
  assert.equal(normaliseInviteMode('anything-else'), 'student');
});

test('a class link is bound to its teacher owner and serves any verified CMC caller', () => {
  const classInvite = { ...invite, mode: 'class', studentEmail: '' };
  // Any signed-in student email may use the teacher's class link...
  assert.equal(inviteRecordAllowsCaller(classInvite, caller, config), true);
  assert.equal(inviteRecordAllowsCaller(classInvite, { ...caller, email: 'anyone@example.com' }, config), true);
  // ...but the link still fails closed without an owner/folder/active record.
  assert.equal(inviteRecordAllowsCaller({ ...classInvite, active: false }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...classInvite, folderId: 'another-folder' }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller({ ...classInvite, ownerUid: 'random', ownerEmail: 'random@example.com' }, caller, config), false);
  assert.equal(inviteRecordAllowsCaller(classInvite, { ...caller, email: '' }, config), false);
  // Legacy student records (no mode) keep the strict email binding.
  assert.equal(inviteRecordAllowsCaller({ ...classInvite, mode: undefined }, { ...caller, email: 'anyone@example.com' }, config), false);
});

test('invite lookup receives only the token hash and fails closed', async () => {
  const token = newInviteToken();
  let requestedHash = '';
  const found = await findAllowedInvite({
    token,
    caller,
    overrides: config,
    loadInvite: async (hash) => {
      requestedHash = hash;
      return invite;
    },
  });
  assert.equal(found, invite);
  assert.equal(requestedHash, hashInviteToken(token));
  assert.notEqual(requestedHash, token);
  assert.equal(await findAllowedInvite({
    token,
    caller: { ...caller, email: 'other@example.com' },
    overrides: config,
    loadInvite: async () => invite,
  }), null);
  await assert.rejects(
    findAllowedInvite({ token: 'bad', caller, loadInvite: async () => invite }),
    (error) => error.code === 'invite-invalid',
  );
});
