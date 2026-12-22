# WriteCraft weekly student records

## Current student flow (local-only)

The **Writing Portfolio → Weekly writing** form collects:

- student name (required, maximum 120 characters);
- school ID (required, maximum 100 characters);
- date (`YYYY-MM-DD`, required);
- weekly writing (required, maximum 12,000 characters).

The student must type the weekly writing. The `paste`, paste-input, and drop
handlers on `#weeklyText` prevent pasted or dropped text in that box. The other
WriteCraft editors are unchanged.

A weekly piece is saved as a `weekly` portfolio entry with its own metadata.
Existing coach, grammar, and picture entries remain compatible. Editing a saved
weekly entry updates that local entry. Each student's portfolio and weekly draft
remain separated by CMC student UID; without a UID, storage is session-only.

The student can choose:

- **Save to portfolio only** — local/session storage, with no network request;
- **Download plain text** — an explicit `.txt` download for the teacher, with no
  network request.

The weekly form does **not** submit to Google Drive in this version. It does not
call the Firebase function or request a Drive upload. The name and school ID are
self-entered by the student; a teacher should verify identity before using the
record for official purposes.

The text record has this deliberately simple format:

```text
WriteCraft Weekly Writing Submission
Name: Maya
School ID: AII-12
Date: 2026-12-18

Weekly writing:
The student's typed writing appears here.
```

## Inactive Drive backend draft

The repository also contains an **un deployed** server draft for a possible
future Drive flow. It is not connected to the student form and must not be
deployed or used for a real submission without a new explicit request.

The draft destination folder ID is:

```text
18D1R1GcY0S2PyJzkQTvZmLQuOK7jjLGY
```

Its source endpoint is:

```text
https://us-central1-creative-minds-cambodia.cloudfunctions.net/submitWriteCraftWeekly
```

That endpoint has not been deployed or integration-tested. The draft would require
verified Firebase authentication, Application Default Credentials, Drive API
enablement, and sharing the folder with the function service account. No real
Drive upload has been made.

The existing browser Google OAuth helper is not used for weekly records. It would
ask the current browser user to authorize Google, which would not reliably collect
records in a teacher-owned folder.

No OAuth client secret, refresh token, or service-account private key should be
pasted into chat or committed to the repository.
