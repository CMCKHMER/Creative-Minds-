'use strict';

// One-time WriteCraft Drive secret repair (manual GitHub Actions dispatch).
//
// GOOGLE_DRIVE_OAUTH currently holds only a bare refresh token; the server
// needs flat JSON {client_id, client_secret, refresh_token}. The deploy
// service account can read every version of GOOGLE_DRIVE_OAUTH but cannot
// read a separate temp secret, so the owner adds the client secret as an
// additional GOOGLE_DRIVE_OAUTH version, and this script:
//   1. reads recent GOOGLE_DRIVE_OAUTH versions and classifies each value
//      (bare refresh token / bare client secret / full OAuth JSON)
//   2. combines the newest refresh-token version and client-secret version
//   3. writes the combined flat JSON as the newest GOOGLE_DRIVE_OAUTH version
//
// Secret values and tokens are never printed — only statuses, byte
// lengths, version numbers, and value kinds. If the latest version already
// parses as valid OAuth JSON, the script reports that and changes nothing.

const PROJECT = 'creative-minds-cambodia';
const OAUTH_SECRET = 'GOOGLE_DRIVE_OAUTH';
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

function secretBase() {
  return `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${OAUTH_SECRET}`;
}

async function readVersion(client, versionId) {
  const res = await client.request({
    method: 'GET',
    url: `${secretBase()}/versions/${versionId}:access`,
  });
  const encoded = res.data && res.data.payload && res.data.payload.data;
  if (!encoded) throw new Error('access response carried no payload');
  return Buffer.from(encoded, 'base64').toString('utf8');
}

function classifyValue(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return 'empty';
  if (parseDriveOAuth) {
    try {
      parseDriveOAuth(trimmed);
      return 'oauth-json-valid';
    } catch {
      // fall through to bare-value classification
    }
  }
  if (trimmed.startsWith('1//')) return 'bare-refresh-token';
  if (trimmed.startsWith('GOCSPX-')) return 'bare-client-secret';
  if (trimmed.startsWith('{')) return 'json-other';
  return 'other-text';
}

async function main() {
  const { GoogleAuth } = require('google-auth-library');
  const auth = new GoogleAuth({
    keyFile: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    scopes: ['https://www.googleapis.com/auth/cloud-platform'],
  });
  const client = await auth.getClient();

  // Stage 1: list recent versions and classify each (values never printed).
  let versions = [];
  try {
    const res = await client.request({
      method: 'GET',
      url: `${secretBase()}/versions?pageSize=10`,
    });
    versions = ((res.data && res.data.versions) || [])
      .map((v) => ({ id: String(v.name || '').split('/versions/')[1] || '', state: String(v.state || '') }))
      .filter((v) => v.id);
    note('1-list-versions', `status=${res.status} versions=${versions.map((v) => `${v.id}:${v.state}`).join(',')}`);
  } catch (error) {
    note('1-list-versions', `FAILED status=${(error.response && error.response.status) || 'unknown'} message=${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  const found = { refreshToken: '', refreshVersion: '', clientSecret: '', clientVersion: '' };
  // Newest first: the API already returns recent versions first.
  for (const version of versions) {
    if (version.state && version.state !== 'ENABLED') continue;
    let raw = '';
    try {
      raw = await readVersion(client, version.id);
    } catch (error) {
      note('2-classify-versions', `version=${version.id} accessFailed=${(error.response && error.response.status) || 'unknown'}`);
      continue;
    }
    const kind = classifyValue(raw);
    note('2-classify-versions', `version=${version.id} kind=${kind} bytes=${Buffer.byteLength(raw)}`);
    if (kind === 'oauth-json-valid') {
      note('2-classify-versions', `version=${version.id} already-valid-oauth-json; nothing to repair`);
      return;
    }
    if (kind === 'bare-refresh-token' && !found.refreshToken) {
      found.refreshToken = raw.trim();
      found.refreshVersion = version.id;
    }
    if (kind === 'bare-client-secret' && !found.clientSecret) {
      found.clientSecret = raw.trim();
      found.clientVersion = version.id;
    }
    if (found.refreshToken && found.clientSecret) break;
  }

  if (!found.refreshToken || !found.clientSecret) {
    note(
      '2-classify-versions',
      `FAILED missing piece(s): refreshToken=${Boolean(found.refreshToken)} (from version ${found.refreshVersion || 'none'}) ` +
        `clientSecret=${Boolean(found.clientSecret)} (from version ${found.clientVersion || 'none'}) — ` +
        'add a GOOGLE_DRIVE_OAUTH version containing only the client secret (GOCSPX-...), then re-run',
      true,
    );
    process.exitCode = 1;
    return;
  }

  // Stage 3a: report which permissions the caller actually holds on the
  // secret (testIamPermissions grants list only; no values involved).
  try {
    const res = await client.request({
      method: 'POST',
      url: `https://secretmanager.googleapis.com/v1/projects/${PROJECT}/secrets/${OAUTH_SECRET}:testIamPermissions`,
      data: {
        permissions: [
          'secretmanager.versions.add',
          'secretmanager.secrets.setIamPolicy',
          'secretmanager.versions.access',
          'secretmanager.secrets.get',
        ],
      },
    });
    const granted = (res.data && res.data.permissions) || [];
    note(
      '3a-iam-preflight',
      `status=${res.status} versionsAdd=${granted.includes('secretmanager.versions.add')} ` +
        `setIamPolicy=${granted.includes('secretmanager.secrets.setIamPolicy')} ` +
        `versionsAccess=${granted.includes('secretmanager.versions.access')} secretsGet=${granted.includes('secretmanager.secrets.get')}`,
    );
  } catch (error) {
    const apiError = (error.response && error.response.data && error.response.data.error) || {};
    note('3a-iam-preflight', `FAILED status=${(error.response && error.response.status) || 'unknown'} code=${sanitise(apiError.code || '')} message=${sanitise(apiError.message || '')}`, true);
  }

  // Stage 3: write the combined flat JSON as the newest version.
  const combined = JSON.stringify({
    client_id: CLIENT_ID,
    client_secret: found.clientSecret,
    refresh_token: found.refreshToken,
  });
  try {
    // Plain fetch (not gaxios): gaxios redacts its error message whenever
    // the request carried secret data, hiding the API's real reason.
    const tokenResponse = await client.getAccessToken();
    const bearer = typeof tokenResponse === 'string' ? tokenResponse : tokenResponse && (tokenResponse.token || tokenResponse.access_token);
    if (!bearer) throw new Error('no access token returned by ADC client');
    // Correct REST shape (per firebase-tools' own Secret Manager client):
    // POST .../secrets/{name}:addVersion with { payload: { data: <base64> } }.
    const res = await fetch(`${secretBase()}:addVersion`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${bearer}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        payload: {
          data: Buffer.from(combined, 'utf8').toString('base64'),
        },
      }),
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = {};
    }
    if (!res.ok) {
      const apiError = data.error || {};
      note(
        '3-write-new-version',
        `FAILED status=${res.status} code=${sanitise(apiError.code || '')} grpc=${sanitise(apiError.status || '')} ` +
          `message=${sanitise(apiError.message || text)}`,
        true,
      );
      process.exitCode = 1;
      return;
    }
    const versionName = String(data.name || '');
    const version = versionName.split('/versions/')[1] || 'unknown';
    note(
      '3-write-new-version',
      `status=${res.status} newVersion=${sanitise(version)} bytes=${Buffer.byteLength(combined)} ` +
        `combinedFrom=refresh@v${found.refreshVersion}+secret@v${found.clientVersion}`,
    );
  } catch (error) {
    note('3-write-new-version', `FAILED ${sanitise(error.message)}`, true);
    process.exitCode = 1;
    return;
  }

  note('4-cleanup-hint', 'repair complete; delete the temporary GOOGLE_DRIVE_CLIENT_SECRET secret manually if it exists');
}

main().catch((error) => {
  note('0-repair', `FAILED ${sanitise(error.message)}`, true);
  process.exitCode = 1;
});
