'use strict';

// One-time WriteCraft Drive secret repair (manual GitHub Actions dispatch).
//
// The live GOOGLE_DRIVE_OAUTH secret currently holds only a bare refresh
// token. The owner creates a temporary GOOGLE_DRIVE_CLIENT_SECRET secret
// containing just the OAuth client secret, and this script:
//   1. reads the bare refresh token from GOOGLE_DRIVE_OAUTH
//   2. reads the client secret from GOOGLE_DRIVE_CLIENT_SECRET
//   3. writes a new GOOGLE_DRIVE_OAUTH version containing the flat JSON
//      {client_id, client_secret, refresh_token} the server expects
//   4. deletes the temporary secret
//
// Secret values and tokens are never printed — only statuses, byte
// lengths, and version numbers. If GOOGLE_DRIVE_OAUTH already parses as
// valid OAuth JSON, the script reports that and changes nothing.

const PROJECT = 'creative-minds-cambodia';
const OAUTH_SECRET = 'GOOGLE_DRIVE_OAUTH';
const TEMP_SECRET = 'GOOGLE_DRIVE_CLIENT_SECRET';
// Public OAuth client identifier for this project (not a credential).
const CLIENT_ID = '519217757765-rmmpg4doa1g78v16mhjmer26a14r5r9c.apps.googleusercontent.com';

let submissionLib = {};
try {
  submissionLib = require('../../functions/lib/writeCraftSubmission.cjs');
} catch {
  submissionLib = {};
}
const parseDriveOAuth = typeof submissionLib.parseDriveOAuth === 'function' ? submissionLib.parseDriveOAuth : null;

function sanitise(value) {
  return String(value == null ? '' : value).replace(/[\r\n]+/g, ' ').slice(0, 300);
}

function note(stage, message, isError = false) {
  const line = `stage=${stage} ${message}`;
  console.log(`::${isError ? 'error' : 'warning'} title=WriteCraftSecretRepair ${stage}::${sanitise(line)}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    require('node:fs').appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${line}\n\n`);
  }
}

async function readSecret(client, secretId) {
  const res = await client.request({
    method: 'GET',
    url: `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${secretId}/versions/latest:access`,
  });
  const encoded = res.data && res.data.payload && res.data.payload.data;
  if (!encoded) throw new Error('access response carried no payload');
  return { status: res.status, value: Buffer.from(encoded, 'base64').toString('utf8') };
}

async function main() {
  const { GoogleAuth } = require('google-auth-library');
  const auth = new GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();

  // Stage 1: current GOOGLE_DRIVE_OAUTH content classification.
  let currentRaw = '';
  try {
    const current = await readSecret(client, OAUTH_SECRET);
    currentRaw = current.value;
    note('1-current-secret', `status=${current.status} bytes=${Buffer.byteLength(currentRaw)}`);
  } catch (error) {
    note('1-current-secret', `FAILED status=${(error.response && error.response.status) || 'unknown'} message=${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  let refreshToken = '';
  let alreadyValid = false;
  if (parseDriveOAuth) {
    try {
      refreshToken = parseDriveOAuth(currentRaw).refreshToken;
      alreadyValid = true;
    } catch {
      alreadyValid = false;
    }
  }
  if (!alreadyValid) {
    const trimmed = currentRaw.trim();
    if (trimmed.startsWith('1//')) {
      refreshToken = trimmed;
      note('1-current-secret', 'content=bare-refresh-token (expected pre-repair state)');
    } else {
      note('1-current-secret', 'FAILED content is neither valid OAuth JSON nor a bare refresh token; aborting without changes');
      process.exitCode = 1;
      return;
    }
  } else {
    note('1-current-secret', 'content=already-valid-oauth-json; nothing to repair');
    return;
  }

  // Stage 2: temporary client-secret secret.
  let clientSecret = '';
  try {
    const temp = await readSecret(client, TEMP_SECRET);
    const raw = temp.value.trim();
    try {
      const parsed = JSON.parse(raw);
      const source = parsed && (parsed.web || parsed.installed) ? parsed.web || parsed.installed : parsed;
      clientSecret = String((source && (source.client_secret || source.clientSecret)) || '').trim();
      if (!clientSecret && typeof parsed === 'string') clientSecret = parsed.trim();
    } catch {
      clientSecret = raw;
    }
    note('2-temp-secret', `status=${temp.status} clientSecretPresent=${Boolean(clientSecret)} len=${clientSecret.length} kind=${clientSecret.startsWith('GOCSPX-') ? 'gocspx' : 'other'}`);
  } catch (error) {
    note(
      '2-temp-secret',
      `FAILED status=${(error.response && error.response.status) || 'unknown'} — create secret ${TEMP_SECRET} containing only the client secret, then re-run`,
      true,
    );
    process.exitCode = 1;
    return;
  }
  if (!clientSecret) {
    note('2-temp-secret', 'FAILED temporary secret held no client secret value; aborting without changes', true);
    process.exitCode = 1;
    return;
  }

  // Stage 3: write the combined flat JSON as a new GOOGLE_DRIVE_OAUTH version.
  const combined = JSON.stringify({
    client_id: CLIENT_ID,
    client_secret: clientSecret,
    refresh_token: refreshToken,
  });
  try {
    const res = await client.request({
      method: 'POST',
      url: `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${OAUTH_SECRET}/versions:add`,
      data: {
        data: Buffer.from(combined, 'utf8').toString('base64'),
        dataEncoding: 'BASE64',
      },
    });
    const versionName = String((res.data && res.data.name) || '');
    const version = versionName.split('/versions/')[1] || 'unknown';
    note('3-write-new-version', `status=${res.status} newVersion=${sanitise(version)} bytes=${Buffer.byteLength(combined)}`);
  } catch (error) {
    note('3-write-new-version', `FAILED status=${(error.response && error.response.status) || 'unknown'} message=${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  // Stage 4: delete the temporary secret (best effort, reported either way).
  try {
    const res = await client.request({
      method: 'DELETE',
      url: `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${TEMP_SECRET}`,
    });
    note('4-delete-temp-secret', `status=${res.status} temporary secret deleted`);
  } catch (error) {
    note('4-delete-temp-secret', `status=${(error.response && error.response.status) || 'unknown'} delete failed; remove ${TEMP_SECRET} manually in Secret Manager`, true);
  }
}

main().catch((error) => {
  note('0-repair', `FAILED ${sanitise(error.message)}`, true);
  process.exitCode = 1;
});
