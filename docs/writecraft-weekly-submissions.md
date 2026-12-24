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
- **Submit to Drive** — visible only after a qualified teacher/admin shares a
  unique invite link bound to the student's CMC email; save the local fallback
  copy first, then send the validated record through the authenticated Firebase
  function.

The submit action uses the existing `CMC_GATE` session and refreshes an expired
or stale session when a refresh token is available. It sends a Bearer Firebase
ID token, the four validated fields, the portfolio entry's submission ID, and
the invite token. The browser hides **Submit to Drive** until
`writeCraftInviteAccess` validates both the invite and the signed-in CMC email;
the submission function validates them again before calling Drive. Random
visitors and students with a different CMC email do not see the upload option.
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
server-minted legacy claim, validates the submission, and requires a valid
invite bound to that caller's CMC email. Invite tokens are random 256-bit
values; only their SHA-256 hashes are stored in the server-only
`writecraft_invites` Firestore collection. The default-deny Firestore rules
prevent browser reads or writes of that collection.

Two companion functions support the flow:

- `createWriteCraftInvite` — POST-only and restricted to the site-admin UID or
  the configured Drive-owner email (optionally `WRITE_CRAFT_ADMIN_EMAIL`). By
  default it requires the student's CMC email and returns a unique
  email-bound invite token. With `{ "mode": "class" }` it instead returns one
  class-link token whose Firestore record is bound to the creating teacher
  (`ownerUid`/`ownerEmail`); any verified CMC student who opens that link may
  submit into that teacher's folder, and there is no upload path without a
  valid link. Anyone who obtains a class link can use it, so share it only
  with the class.
- `writeCraftInviteAccess` — verifies the caller and reports only whether the
  browser may create an invite or use the supplied invite for Drive upload.

For the selected My Drive flow, the submission function uses the teacher-owned
OAuth refresh token in the Firebase secret `GOOGLE_DRIVE_OAUTH` to obtain a
Drive access token; ADC remains available as a fallback for a shared-drive
deployment. It uploads plain text with `supportsAllDrives=true` and requests
only the per-file `drive.file` scope. Google response bodies and student writing
are not returned in error logs.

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
4. Deploy the submission and invite functions with that secret. Set
   `WRITE_CRAFT_DRIVE_OWNER_EMAIL` if the Drive owner differs from the current
   default; the site-admin UID is already configured in the server code.
5. As the site admin or Drive owner, create invites from the weekly panel —
   either paste one student CMC email per line (a whole class list) and the
   panel generates each student's unique email-bound link in one run, with
   per-student Copy buttons and a Copy-all list (share each only with that
   student), or click **Create my class link** for a single link tied to your
   teacher account that any signed-in CMC student in your class can use
   (share it only with your class — anyone who gets the link can submit).
   The student signs
   in to CMC with the same email and opens the link to enable **Submit to
   Drive**. Then perform a real authenticated student upload and folder
   read-back.

A teacher-account connection test uploaded and read back a no-student-data text
file in this folder; the test file was moved to trash. That verifies access for
the connected teacher account only, not the Firebase function or a student
submission. No OAuth secret was added to the repository or deployed by this work.

The connected Drive account refused shared-drive creation with a 403, so no
shared drive was created. The folder was changed to owner-only access and
verified to have no anyone-with-link reader permission. Keep it non-publicly
writable; students upload through the teacher-owned function, not by receiving
Drive folder permission. Do not silently broaden to the restricted full-Drive
scope.

A real authenticated student upload using an email-bound invite, followed by a
folder read-back, is required before calling delivery enabled. Deploy and verify
all three functions before publishing the updated static page. Until those steps
succeed, **Submit to Drive** remains hidden and the local save and explicit text
download are the reliable fallbacks.

No OAuth client secret, refresh token, service-account private key, or other
credential should be pasted into chat or committed to the repository.
