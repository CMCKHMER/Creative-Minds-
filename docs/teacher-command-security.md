# Teacher Command Center security review

## Important boundary

The Command Center is a navigation page in `public/`, published as static HTML on GitHub Pages. Its teacher sign-in overlay is a **navigation aid**, not an authorization boundary: a visitor can download the HTML directly, disable JavaScript or alter browser storage. It must not contain confidential data. The public Khmer History and Science pages should remain independently accessible.

## Findings requiring action

1. The World Class 1 teacher-edition pages in `public/gep/world-class-1/` contain answer material in the HTML (for example, `data-answer` attributes). A client-side teacher gate does not protect the underlying files. Treat these answers as already exposed. Some student tests and other educational pages also include answers for client-side grading; decide which materials must actually be confidential before moving them.
2. The repository and GitHub Pages build can distribute anything under `public/`. Removing a link or adding a guard will not make a file private. Removing a file from a new deployment also does not erase Git history, caches or previous copies. Do not commit new confidential materials to the public repository.
3. Firestore rules protect some sensitive data, including teacher secrets and owner-stamped test keys, but deployed rules and existing documents must be independently checked. Public collections such as `drill_attempts`, `classes` and `studio_docs` are intentionally readable under the current rules; do not place confidential information there. Legacy unstamped test keys have broader teacher access under the current rules.
4. A revoked school-domain user previously retained access to teacher workspaces using `isCmcTeacher()`. The source rules now deny that path for revoked users, while preserving the site-owner admin grant. This change is not effective until the rules are tested and deployed to the actual Firebase project.

## Inventory and verification (local review)

- The existing biweekly answer seal check passes for 48 test pages and 678 questions. Its private decryption key is intended to be read from `teacher_secrets/answer-seal` under Firestore rules. This check does not establish that the live rules are deployed, that the key is installed privately, or that other materials are sealed.
- All 12 World Class 1 unit pages contain answer markers in their published HTML. The World Class build script can recreate plaintext keys, so securing only a generated page would not stop a later rebuild from re-exposing them.
- Three of the four `public/toefl-ibt/*-MIGRATED.html` pages match a basic answer-marker scan; assignment data and teacher notes also ship in the application bundle. This is not an exhaustive inventory, and some instructional practice may intentionally show answers.
- The repository is public. Previously published keys should be considered compromised even after their current copies are replaced.
- Java 21 was obtained for local testing, but the Firestore emulator download is blocked by network access to Google Cloud Storage. The Firebase CLI is not authenticated in this environment. Neither live authorization nor emulator behavior has been verified.

## Migration needed for real protection

- Inventory which books, tests, answer keys and student records must be restricted; move their authoritative copies out of the public Git repository and GitHub Pages artifact to private, authenticated storage. Replace already-exposed confidential material if secrecy matters.
- Serve teacher resources through Firebase Storage or another backend that validates Firebase identity and enforces verified-teacher and owner authorization on every read. Do not use publicly shareable download-token URLs for confidential content.
- Migrate links and workflows before removing public copies, so teachers do not lose access. Audit student-facing copies independently: an answer embedded in student-delivered HTML or JavaScript is visible to that student.
- Test unauthenticated, unverified, student, approved teacher, revoked teacher, another teacher and owner-admin identities against the emulator and live deployed rules. Verify authorization failures on actual resource URLs and API calls, not just UI overlays.
- Review exposure and retention of public scoreboard/class/share data with the owner, and restrict or migrate sensitive fields before changing existing integrations.
- Deploy reviewed Firestore/Storage rules through the approved Firebase release process and verify the published versions. A Git commit or pull request does not deploy them.
