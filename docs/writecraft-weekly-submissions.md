# WriteCraft weekly student records

## Student flow and local fallbacks

The **Writing Portfolio → Weekly writing** form collects:

- student name (required, maximum 120 characters);
- school ID (required, maximum 100 characters);
- date (`YYYY-MM-DD`, required);
- weekly writing (required, maximum 12,000 characters).

Students must type their writing. Delegated `paste`, paste-input, and drop handlers
cover `#coachText`, `#grammarText`, `#pictureNotes`, `#pictureText`, `#weeklyText`,
and the dynamically rendered `#templateSections textarea` fields in Creative
Studio. This prevents pasted or dropped text in every WriteCraft writing field.
Names, school IDs, and other non-writing controls are unchanged.

A weekly piece is saved as a `weekly` portfolio entry with its own metadata.
Existing coach, grammar, and picture entries remain compatible. Editing a saved
weekly entry updates that local entry. Each student's portfolio and weekly draft
remain separated by CMC student UID; without a UID, storage is session-only.
The portfolio still has a maximum of 60 entries.

The student can choose:

- **Save to portfolio only** — local/session storage, with no network request;
- **Download plain text** — an explicit `.txt` download for the teacher, with no
  network request;
- **Submit to Drive** — save the local fallback copy first, then send the
  validated record through the authenticated Firebase function.

The submit action uses the existing `CMC_GATE` session and refreshes an expired
or stale session when a refresh token is available. It sends a Bearer Firebase
ID token, the four validated fields, and the portfolio entry's submission ID.
It does not ask the browser for Google OAuth access and does not store a Google
credential in the page. A failed or unauthorized Drive attempt leaves the local
copy intact and tells the student to use **Download plain text**. A successful
response includes a Drive file link when Google provides one.

The text record has this deliberately simple format:

```text
WriteCraft Weekly Writing Submission
Name: Maya
School ID: AII-12
Date: 2026-12-18

Weekly writing:
The student's typed writing appears here.
```

The name and school ID are self-entered by the student. Firebase authentication
verifies the CMC account and its email-verification policy; it does not replace
teacher verification of the student's identity.

## Drive function and deployment status

The repository contains the direct-submission implementation for:

```text
https://us-central1-creative-minds-cambodia.cloudfunctions.net/submitWriteCraftWeekly
```

The destination folder ID is:

```text
18D1R1GcY0S2PyJzkQTvZmLQuOK7jjLGY
```

The function is POST-only. It verifies the Firebase ID token with revocation
checking, accepts the standard `email_verified` claim or the active
server-minted legacy claim, and validates the submission. For the selected
My Drive flow, it uses the teacher-owned OAuth refresh token in the Firebase
secret `GOOGLE_DRIVE_OAUTH` to obtain a Drive access token; ADC remains
available as a fallback for a shared-drive deployment. It uploads plain text
with `supportsAllDrives=true` and requests only the per-file `drive.file` scope.
Google response bodies and student writing are not returned in error logs.

**Live activation is not yet verified.** The destination is a folder in
**My Drive**. A folder/share link is only an identifier; it does not authorize
the function. To activate teacher-owned OAuth:

1. Enable the Drive API and configure the Google Cloud OAuth consent screen
   with the `drive.file` scope.
2. Create an OAuth client and authorize the teacher Google account with offline
   access. Obtain the refresh token through a secure setup flow, not by posting
   it here. If `drive.file` requires folder access through Google Picker,
   authorize this folder during that flow.
3. Store the OAuth JSON directly in Firebase/Google Cloud Secret Manager as
   `GOOGLE_DRIVE_OAUTH`, with `client_id`, `client_secret`, and `refresh_token`
   fields. Never commit it or paste the values into chat.
4. Deploy the function with that secret, then perform a real authenticated
   student upload and folder read-back.

A teacher-account connection test uploaded and read back a no-student-data text
file in this folder; the test file was moved to trash. That verifies access for
the connected teacher account only, not the Firebase function or a student
submission. No OAuth secret was added to the repository or deployed by this work.

The connected Drive account refused shared-drive creation with a 403, so no
shared drive was created. The folder currently has an anyone-with-link reader
permission; review that before storing student records. Do not make it publicly
writable or silently broaden to the restricted full-Drive scope.

A real authenticated student upload and a folder read-back are required before
calling delivery enabled. Deploy and verify the backend before publishing the
updated static page. Until those steps succeed, the local save and explicit text
download are the reliable fallbacks.

No OAuth client secret, refresh token, service-account private key, or other
credential should be pasted into chat or committed to the repository.
