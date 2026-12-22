'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_DRIVE_FOLDER_ID,
  DRIVE_SCOPE,
  normaliseWeeklySubmission,
  weeklySubmissionText,
  weeklySubmissionFileName,
  hasVerifiedStudentEmail,
  parseDriveOAuth,
  getDriveAccessToken,
  uploadWeeklyToDrive,
} = require('./writeCraftSubmission.cjs');

const valid = {
  name: 'Maya',
  schoolId: 'AII-12',
  date: '2026-12-18',
  writing: 'The lanterns glowed above the market. I walked home safely.',
};

test('weekly validation rejects incomplete records and impossible dates', () => {
  assert.equal(normaliseWeeklySubmission(valid).ok, true);
  assert.ok(normaliseWeeklySubmission({ ...valid, name: '' }).errors.includes('name'));
  assert.ok(normaliseWeeklySubmission({ ...valid, schoolId: '' }).errors.includes('schoolId'));
  assert.ok(normaliseWeeklySubmission({ ...valid, date: '2026-02-30' }).errors.includes('date'));
  assert.ok(normaliseWeeklySubmission({ ...valid, writing: '' }).errors.includes('writing'));
});

test('only verified Firebase or active legacy claims authorize student submissions', () => {
  assert.equal(hasVerifiedStudentEmail({ email_verified: true }), true);
  assert.equal(hasVerifiedStudentEmail({ email_verified: false, legacy_email_verified: true }), true);
  assert.equal(hasVerifiedStudentEmail({ email_verified: false }), false);
  assert.equal(hasVerifiedStudentEmail({ legacy_email_verified: true, legacy_email_revoked: true }), false);
  assert.equal(hasVerifiedStudentEmail(null), false);
  assert.equal(DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive.file');
});

test('teacher OAuth secrets are parsed without exposing malformed input', () => {
  assert.deepEqual(parseDriveOAuth(JSON.stringify({
    client_id: 'client-id', client_secret: 'client-secret', refresh_token: 'refresh-token',
  })), { clientId: 'client-id', clientSecret: 'client-secret', refreshToken: 'refresh-token' });
  assert.equal(parseDriveOAuth(JSON.stringify({ web: {
    client_id: 'nested-id', client_secret: 'nested-secret', refresh_token: 'nested-refresh',
  } })).clientId, 'nested-id');
  assert.equal(parseDriveOAuth(''), null);
  assert.throws(() => parseDriveOAuth('{not-json'), (error) => {
    return error.code === 'drive-not-configured' && !error.message.includes('{not-json');
  });
  assert.throws(() => parseDriveOAuth(JSON.stringify({ client_id: 'incomplete' })),
    (error) => error.code === 'drive-not-configured');
});

test('teacher OAuth uses its refresh token and ADC remains the fallback', async () => {
  let oauthClient;
  class FakeOAuth2Client {
    constructor(clientId, clientSecret) {
      this.clientId = clientId;
      this.clientSecret = clientSecret;
      oauthClient = this;
    }
    setCredentials(credentials) { this.credentials = credentials; }
    async getAccessToken() { return { token: 'teacher-token' }; }
  }
  class UnusedGoogleAuth {
    constructor() { throw new Error('ADC must not be used for teacher OAuth'); }
  }
  const token = await getDriveAccessToken({
    oauthJson: JSON.stringify({ client_id: 'id', client_secret: 'secret', refresh_token: 'refresh' }),
    authLibrary: { OAuth2Client: FakeOAuth2Client, GoogleAuth: UnusedGoogleAuth },
  });
  assert.equal(token, 'teacher-token');
  assert.equal(oauthClient.clientId, 'id');
  assert.equal(oauthClient.clientSecret, 'secret');
  assert.deepEqual(oauthClient.credentials, { refresh_token: 'refresh' });

  let adcScopes;
  class FakeGoogleAuth {
    constructor(options) { adcScopes = options.scopes; }
    async getClient() { return { getAccessToken: async () => 'adc-token' }; }
  }
  const fallback = await getDriveAccessToken({
    oauthJson: '',
    authLibrary: { OAuth2Client: FakeOAuth2Client, GoogleAuth: FakeGoogleAuth },
  });
  assert.equal(fallback, 'adc-token');
  assert.deepEqual(adcScopes, [DRIVE_SCOPE]);
});

test('teacher record is plain text with all requested metadata', () => {
  assert.equal(weeklySubmissionText(valid), [
    'WriteCraft Weekly Writing Submission',
    'Name: Maya',
    'School ID: AII-12',
    'Date: 2026-12-18',
    '',
    'Weekly writing:',
    valid.writing,
  ].join('\n'));
  assert.equal(weeklySubmissionFileName(valid, 'entry-1'), 'writecraft-weekly-2026-12-18-AII-12-entry-1.txt');
});

test('Drive upload sends the supplied folder and plain-text multipart content', async () => {
  let request;
  const file = await uploadWeeklyToDrive({
    input: valid,
    submissionId: 'entry-1',
    accessToken: 'test-token',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ id: 'drive-1', name: 'weekly.txt', webViewLink: 'https://drive.example/file', parents: [DEFAULT_DRIVE_FOLDER_ID] }),
      };
    },
  });
  assert.equal(file.id, 'drive-1');
  assert.deepEqual(file.parents, [DEFAULT_DRIVE_FOLDER_ID]);
  assert.match(request.url, /uploadType=multipart/);
  assert.match(request.url, /supportsAllDrives=true/);
  assert.equal(request.options.headers.Authorization, 'Bearer test-token');
  const body = request.options.body.toString('utf8');
  assert.ok(body.includes(DEFAULT_DRIVE_FOLDER_ID));
  assert.ok(body.includes('WriteCraft Weekly Writing Submission'));
  assert.ok(body.includes('Name: Maya'));
  assert.ok(body.includes(valid.writing));
  assert.ok(body.includes('Content-Type: text/plain; charset=UTF-8'));
});

test('Drive failures do not become successful submissions', async () => {
  await assert.rejects(
    uploadWeeklyToDrive({
      input: valid,
      submissionId: 'entry-1',
      accessToken: 'test-token',
      fetchImpl: async () => ({ ok: false, status: 403, text: async () => '{"error":"denied"}' }),
    }),
    (error) => error.code === 'drive-upload-failed' && error.status === 403,
  );
  await assert.rejects(
    uploadWeeklyToDrive({ input: valid, submissionId: 'entry-1', accessToken: '' }),
    (error) => error.code === 'drive-not-configured',
  );
});
