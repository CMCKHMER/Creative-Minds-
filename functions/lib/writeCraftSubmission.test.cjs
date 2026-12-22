'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  DEFAULT_DRIVE_FOLDER_ID,
  normaliseWeeklySubmission,
  weeklySubmissionText,
  weeklySubmissionFileName,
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
        text: async () => JSON.stringify({ id: 'drive-1', name: 'weekly.txt', webViewLink: 'https://drive.example/file' }),
      };
    },
  });
  assert.equal(file.id, 'drive-1');
  assert.match(request.url, /uploadType=multipart/);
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
