'use strict';

// WriteCraft weekly submissions are plain text. Keep these limits and the
// text layout in sync with public/assets/js/cmc-writecraft-engine.js.
const DEFAULT_DRIVE_FOLDER_ID = '18D1R1GcY0S2PyJzkQTvZmLQuOK7jjLGY';
const MAX_NAME = 120;
const MAX_SCHOOL_ID = 100;
const MAX_WRITING = 12000;
const DRIVE_UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
// Keep the per-file scope. The deployed Application Default Credentials and
// scope must be authorized for this exact destination; service-account sharing
// alone is not a verified upload setup for this My Drive folder.
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

function validWritingDate(value) {
  const date = String(value || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

function normaliseWeeklySubmission(input) {
  const source = input && typeof input === 'object' ? input : {};
  const name = String(source.name || '').trim();
  const schoolId = String(source.schoolId || '').trim();
  const writingDate = String(source.date || source.writingDate || '').trim();
  const writing = String(source.writing || source.text || '').trim();
  const errors = [];
  if (!name) errors.push('name');
  if (name.length > MAX_NAME) errors.push('name-too-long');
  if (!schoolId) errors.push('schoolId');
  if (schoolId.length > MAX_SCHOOL_ID) errors.push('schoolId-too-long');
  if (!validWritingDate(writingDate)) errors.push('date');
  if (!writing) errors.push('writing');
  if (writing.length > MAX_WRITING) errors.push('writing-too-long');
  return {
    ok: errors.length === 0,
    errors,
    value: {
      name: name.slice(0, MAX_NAME),
      schoolId: schoolId.slice(0, MAX_SCHOOL_ID),
      date: writingDate.slice(0, 10),
      writing: writing.slice(0, MAX_WRITING),
    },
  };
}

function weeklySubmissionText(input) {
  const result = normaliseWeeklySubmission(input);
  if (!result.ok) return '';
  const { name, schoolId, date, writing } = result.value;
  return [
    'WriteCraft Weekly Writing Submission',
    `Name: ${name}`,
    `School ID: ${schoolId}`,
    `Date: ${date}`,
    '',
    'Weekly writing:',
    writing,
  ].join('\n');
}

function filePart(value) {
  return String(value || '').normalize('NFKD')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'student';
}

function weeklySubmissionFileName(input, submissionId = '') {
  const result = normaliseWeeklySubmission(input);
  if (!result.ok) return 'writecraft-weekly.txt';
  const id = filePart(submissionId).slice(0, 80);
  return `writecraft-weekly-${result.value.date}-${filePart(result.value.schoolId)}-${id}.txt`;
}

function submissionError(code, message, status = 400) {
  const error = new Error(message);
  error.code = code;
  error.status = status;
  return error;
}

/** Match the site's server-minted email verification policy. */
function hasVerifiedStudentEmail(claims) {
  if (!claims || typeof claims !== 'object') return false;
  return claims.email_verified === true
    || (claims.legacy_email_verified === true && claims.legacy_email_revoked !== true);
}

/** Parse the teacher-owned OAuth secret without ever exposing its contents. */
function parseDriveOAuth(raw) {
  const value = String(raw || '').trim();
  if (!value) return null;
  let parsed;
  try { parsed = JSON.parse(value); } catch {
    throw submissionError('drive-not-configured', 'Drive OAuth configuration is invalid.', 503);
  }
  const source = parsed && (parsed.web || parsed.installed)
    ? (parsed.web || parsed.installed)
    : parsed;
  const clientId = String(source?.client_id || source?.clientId || '').trim();
  const clientSecret = String(source?.client_secret || source?.clientSecret || '').trim();
  const refreshToken = String(source?.refresh_token || source?.refreshToken || '').trim();
  if (!clientId || !clientSecret || !refreshToken) {
    throw submissionError('drive-not-configured', 'Drive OAuth configuration is incomplete.', 503);
  }
  return { clientId, clientSecret, refreshToken };
}

/** Use teacher-owned OAuth when configured, otherwise function ADC. */
async function getDriveAccessToken({ oauthJson = process.env.GOOGLE_DRIVE_OAUTH, authLibrary } = {}) {
  // Lazy loading keeps the pure validation helpers usable without Google SDKs.
  const { GoogleAuth, OAuth2Client } = authLibrary || require('google-auth-library');
  const oauth = parseDriveOAuth(oauthJson);
  let client;
  if (oauth) {
    client = new OAuth2Client(oauth.clientId, oauth.clientSecret);
    client.setCredentials({ refresh_token: oauth.refreshToken });
  } else {
    const auth = new GoogleAuth({ scopes: [DRIVE_SCOPE] });
    client = await auth.getClient();
  }
  const result = await client.getAccessToken();
  const token = typeof result === 'string' ? result : result && result.token;
  if (!token) throw submissionError('drive-not-configured', 'Drive credentials are not configured.', 503);
  return token;
}

async function uploadWeeklyToDrive({ input, submissionId, folderId = DEFAULT_DRIVE_FOLDER_ID, accessToken, fetchImpl = global.fetch }) {
  const validation = normaliseWeeklySubmission(input);
  if (!validation.ok) throw submissionError('invalid-submission', 'The weekly submission is incomplete or invalid.');
  if (!submissionId || !String(submissionId).trim()) throw submissionError('invalid-submission', 'A submission ID is required.');
  if (!folderId) throw submissionError('drive-not-configured', 'A Drive folder is required.', 503);
  if (!accessToken) throw submissionError('drive-not-configured', 'Drive credentials are not configured.', 503);
  if (typeof fetchImpl !== 'function') throw submissionError('drive-not-configured', 'Drive upload is unavailable.', 503);

  const text = weeklySubmissionText(input);
  const name = weeklySubmissionFileName(input, submissionId);
  const boundary = `cmc-weekly-${require('node:crypto').randomUUID()}`;
  const metadata = { name, mimeType: 'text/plain; charset=UTF-8', parents: [folderId] };
  const body = Buffer.concat([
    Buffer.from(`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n`, 'utf8'),
    Buffer.from(`--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n`, 'utf8'),
    Buffer.from(text, 'utf8'),
    Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8'),
  ]);
  const response = await fetchImpl(`${DRIVE_UPLOAD}?uploadType=multipart&supportsAllDrives=true&fields=id,name,mimeType,webViewLink,parents`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  const raw = await response.text();
  let data = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { data = {}; }
  if (!response.ok || !data.id) {
    throw submissionError('drive-upload-failed', 'Google Drive could not save the submission.', response.ok ? 502 : response.status);
  }
  return {
    id: String(data.id),
    name: String(data.name || name),
    mimeType: String(data.mimeType || 'text/plain; charset=UTF-8'),
    webViewLink: String(data.webViewLink || ''),
    parents: Array.isArray(data.parents) ? data.parents.map(String) : [],
  };
}

module.exports = {
  DEFAULT_DRIVE_FOLDER_ID,
  DRIVE_SCOPE,
  normaliseWeeklySubmission,
  weeklySubmissionText,
  weeklySubmissionFileName,
  hasVerifiedStudentEmail,
  parseDriveOAuth,
  getDriveAccessToken,
  uploadWeeklyToDrive,
};
