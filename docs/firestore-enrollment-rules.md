# Firestore enrollment rules

The rules protect class enrollments without changing the public drill leaderboard.
A verified student can get and write their own enrollment; the class owner can
get, list, and delete enrollments. The teacher is verified against the parent
class, not a client-supplied field. Class creation requires the teacher UID to
match the caller. Existing enrollments without a teacher stamp remain readable
and removable by the class owner while the parent class exists.

Class documents and their codes are still publicly readable for the current
join-by-code flow. These rules do **not** prove a student knows the code: a
verified user who knows a class ID can enroll. Restricting that requires a
separate trusted join flow and client migration. Drill attempts are also still
public and need a separate leaderboard/privacy redesign. Rules do not delete
existing data or make previously downloaded data private again.

## Run the emulator tests

Install Node.js 24.12 or newer and Java 21, then run:

```sh
npm ci
npm run test:rules
```

The test command uses the `demo-cmc-enrollment-rules` project and the local
Firestore emulator; it does not deploy or read production data. The Firebase
CLI downloads the emulator on first use. The test suite covers guest,
unverified, student, and teacher access, forged stamps, and legacy records.
CI runs the same suite on pull requests. Also run `npm run rules:min` after any
rules edit to regenerate the console-ready copy.

Before deploying, test teacher roster viewing and deletion, student joining,
and any other consumers against an emulator or non-production Firebase
project. Publishing rules affects live clients immediately; review and deploy
separately. Deleting a parent class does not delete its enrollment subcollection.
