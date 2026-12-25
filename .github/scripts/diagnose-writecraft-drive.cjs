'use strict';

// WriteCraft Drive diagnostic (manual GitHub Actions dispatch only).
//
// Exercises the same path submitWriteCraftWeekly uses, stage by stage:
//   1. read GOOGLE_DRIVE_OAUTH from Secret Manager (values never printed)
//   2. classify the JSON shape + which required fields are present
//   3. exchange the refresh token for an access token
//   4. read the destination folder metadata
//   5. upload a tiny test file, then trash it
//
// Every stage emits a ::warning:: line (visible in run annotations) with
// statuses and Google error reasons only. Failure stages also emit
// ::error:: and set a failing exit code. Secret values, refresh tokens and
// access tokens are never logged.

const crypto = require('node:crypto');

const PROJECT = 'creative-minds-cambodia';
const SECRET = 'GOOGLE_DRIVE_OAUTH';

let submissionLib = {};
try {
  submissionLib = require('../../functions/lib/writeCraftSubmission.cjs');
} catch {
  submissionLib = {};
}
const FOLDER_ID = submissionLib.DEFAULT_DRIVE_FOLDER_ID || '18D1R1GcY0S2PyJzkQTvZmLQuOK7jjLGY';
const parseDriveOAuth = typeof submissionLib.parseDriveOAuth === 'function' ? submissionLib.parseDriveOAuth : null;

function sanitise(value) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').slice(0, 300);
}

function note(stage, message, isError = false) {
  const line = `stage=${stage} ${message}`;
  console.log(`::${isError ? 'error' : 'warning'} title=WriteCraftDriveDiag ${stage}::${sanitise(line)}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    require('node:fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n\n`);
  }
}

function googleError(data) {
  const err = (data && data.error) || {};
  const first = Array.isArray(err.errors) && err.errors[0] ? err.errors[0] : {};
  return `code=${err.code || ''} status=${err.status || ''} reason=${first.reason || ''} message=${sanitise(err.message || first.message || '')}`;
}

async function main() {
  const { GoogleAuth } = require('google-auth-library');
  const auth = new GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();

  // Stage 1: read the secret (payload stays in memory only).
  let secretRaw = '';
  try {
    const res = await client.request({
      method: 'GET',
      url: `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${SECRET}/versions/latest:access`,
    });
    const versionName = String((res.data && res.data.name) || '');
    const version = versionName.split('/versions/')[1] || 'unknown';
    const encoded = res.data && res.data.payload && res.data.payload.data;
    if (!encoded) throw new Error('access response carried no payload');
    secretRaw = Buffer.from(encoded, 'base64').toString('utf8');
    note('1-secret-access', `status=${res.status} latestVersion=${sanitise(version)} bytes=${Buffer.byteLength(secretRaw)}`);
  } catch (error) {
    note('1-secret-access', `FAILED status=${(error.response && error.response.status) || 'unknown'} message=${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  // Stage 2: classify shape + required fields (names/booleans only).
  let parsed;
  try {
    parsed = JSON.parse(secretRaw.trim());
  } catch {
    // Classify by prefix/shape only (never print the stored value) so the
    // owner can recognise what was pasted: a lone token instead of JSON.
    const trimmed = secretRaw.trim();
    const kind = trimmed.startsWith('1//')
      ? 'refresh-token-only'
      : trimmed.startsWith('ya29.')
        ? 'access-token-only'
        : trimmed.startsWith('GOCSPX-')
          ? 'client-secret-only'
          : trimmed.startsWith('{')
            ? 'json-like-but-invalid'
            : 'other-text';
    note(
      '2-secret-shape',
      `FAILED stored secret is not valid JSON kind=${kind} lines=${trimmed.split('\n').length} hasAtSign=${trimmed.includes('@')} bytes=${Buffer.byteLength(secretRaw)}`,
      true,
    );
    process.exitCode = 1;
    return;
  }
  const shapeName = parsed && parsed.web ? 'web' : parsed && parsed.installed ? 'installed' : 'flat';
  const source = shapeName === 'web' ? parsed.web : shapeName === 'installed' ? parsed.installed : parsed;
  const field = (camel, snake) => String((source && (source[snake] || source[camel])) || '');
  const clientId = field('clientId', 'client_id');
  const clientSecret = field('clientSecret', 'client_secret');
  const refreshToken = field('refreshToken', 'refresh_token');
  const refreshKind = refreshToken.startsWith('1//')
    ? 'refresh-token'
    : refreshToken.startsWith('ya29.')
      ? 'access-token-NOT-refresh'
      : 'unknown-format';
  let serverParse = 'not-run';
  if (parseDriveOAuth) {
    try {
      parseDriveOAuth(secretRaw);
      serverParse = 'ok';
    } catch (error) {
      serverParse = `failed:${error.code || 'error'}`;
    }
  }
  note(
    '2-secret-shape',
    `topLevelKeys=${Object.keys(parsed || {}).join(',')} shape=${shapeName} ` +
      `client_id=${Boolean(clientId)} client_secret=${Boolean(clientSecret)} refresh_token=${Boolean(refreshToken)} ` +
      `refreshKind=${refreshKind} refreshLen=${refreshToken.length} serverParse=${serverParse}`,
  );
  if (!clientId || !clientSecret || !refreshToken) {
    note('2-secret-shape', 'FAILED required OAuth field(s) missing from stored secret', true);
    process.exitCode = 1;
    return;
  }

  // Stage 3: refresh-token exchange (token values never printed).
  let accessToken = '';
  try {
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });
    const res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      note(
        '3-token-refresh',
        `FAILED status=${res.status} error=${sanitise(data.error || '')} description=${sanitise(data.error_description || '')}`,
        true,
      );
      process.exitCode = 1;
      return;
    }
    accessToken = String(data.access_token);
    note('3-token-refresh', `status=${res.status} expires_in=${data.expires_in || ''} scope=${sanitise(data.scope || '')}`);
  } catch (error) {
    note('3-token-refresh', `FAILED ${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  const driveHeaders = { Authorization: `Bearer ${accessToken}` };

  // Stage 4: destination folder visibility under the drive.file scope.
  try {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${FOLDER_ID}?fields=id,name,mimeType,ownedByMe,trashed`,
      { headers: driveHeaders },
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      // Expected for a pre-existing folder under the per-file drive.file
      // scope: metadata reads can 404 while multipart upload into the same
      // folder still succeeds (stage 5 is the authoritative check).
      note('4-folder-read', `status=${res.status} ${googleError(data)} hint=folder metadata hidden from drive.file app; stage 5 upload decides`);
    } else {
      note('4-folder-read', `status=${res.status} name=${sanitise(data.name || '')} mimeType=${sanitise(data.mimeType || '')} ownedByMe=${data.ownedByMe} trashed=${data.trashed}`);
    }
  } catch (error) {
    note('4-folder-read', `FAILED ${sanitise(error.message)} hint=stage 5 upload decides`, true);
  }

  // Stage 5: tiny multipart upload into the folder, then trash the test file.
  const boundary = `cmc-diag-${crypto.randomUUID()}`;
  const text = 'WriteCraft diagnostic test file. Safe to delete.';
  const metadata = { name: 'writecraft-diagnostic-test.txt', mimeType: 'text/plain; charset=UTF-8', parents: [FOLDER_ID] };
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`, 'utf8'),
    Buffer.from(`--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n`, 'utf8'),
    Buffer.from(text, 'utf8'),
    Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'),
  ]);
  let createdId = '';
  try {
    const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true&fields=id,name', {
      method: 'POST',
      headers: { ...driveHeaders, 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id) {
      note('5-test-upload', `FAILED status=${res.status} ${googleError(data)}`, true);
      process.exitCode = 1;
      return;
    }
    createdId = String(data.id);
    note('5-test-upload', `status=${res.status} createdFile=${sanitise(data.name || '')} id=${createdId}`);
  } catch (error) {
    note('5-test-upload', `FAILED ${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  try {
    const res = await fetch(`https://www.googleapis.com/drive/v3/files/${createdId}`, {
      method: 'PATCH',
      headers: { ...driveHeaders, 'Content-Type': 'application/json' },
      body: JSON.stringify({ trashed: true }),
    });
    const data = await res.json().catch(() => ({}));
    note('6-cleanup', res.ok ? `status=${res.status} test file trashed` : `FAILED status=${res.status} ${googleError(data)}`, !res.ok);
    if (!res.ok) process.exitCode = 1;
  } catch (error) {
    note('6-cleanup', `FAILED ${sanitise(error.message)}`, true);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  note('0-diagnostic', `FAILED ${sanitise(error.message)}`, true);
  process.exitCode = 1;
});
