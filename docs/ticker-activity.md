# Ticker activity and teacher rankings

The public ticker displays anonymous totals from the scheduled
`ticker_public/latest` document (after the staged rollout below). “Recorded practice submissions today” counts
non-assignment `drill_attempts` rows; “public assignment submissions” counts
rows with `drillSource: assignment` in the seven-day rollup. Neither claims to
include private invite attempts or every kind of classroom activity. The
existing `activeStudents` rollup deduplicates by display name, not authenticated
identity, so it is not displayed as a count of people. The ticker never queries
individual attempts or shows student names or scores. If the rollup is stale,
invalid, or unavailable, the ticker says totals are unavailable; no data is
fabricated or recovered from private results.

This change limits what the **ticker displays**, not what Firestore exposes.
The existing rules allow public reads of `drill_attempts`, and the existing
rollup writes a name-based `leaderboard` into a publicly readable document.
Those existing surfaces remain publicly readable; protecting their underlying
data requires a separate security and compatibility review and deployment.

The user requested a teacher leaderboard based on classroom activity and an
appropriate public-sharing setting. **It is not enabled:** the existing
aggregate's `leaderboard` is grouped by `studentName`, not teacher; there is no
verified public teacher opt-in or authoritative public teacher-activity
rollup. Existing class-attribution inputs are not sufficient proof of a valid
classroom association: the current attempt rules do not verify enrollment for
`classId`, and class creation rules do not bind `teacherUid` to the caller.

Before publishing rankings, add a teacher-controlled, revocable public opt-in;
verify teacher identity and classroom ownership server-side; derive a narrowly
defined activity metric from authorized, membership-validated events; publish
only opted-in teacher display names and the chosen aggregate (never student
records); test revocation and security rules; and deploy those backend changes.
Do not substitute student names, client-provided role claims, or fabricated
rankings. Historical rows without trustworthy attribution must not be assigned
to teachers.


## Staged security rollout (not deployed by this change)

This is **phase one, not a privacy fix for legacy records**. New rules permit
public GET of only `ticker_public/latest`, deny client writes and list access,
and keep `teacher_ranking_consent/{uid}` private to the matching verified
teacher. Its sole boolean `publicOptIn` can be changed or deleted by that
teacher. Missing consent is not consent. There is no UI, ranking publisher,
or automatic removal of a published ranking yet; do not use this setting to
publish rankings until revocation can remove exposure promptly and reliably.

The rollup atomically writes a strictly allowlisted public document alongside
the unchanged legacy document, so older deployed clients continue to work.
The new ticker reads only the new document, without a legacy fallback. Deploy
rules and the function first, wait for a successful scheduled run, and verify
with an unauthenticated unmasked GET that the new document contains only the
two counters and timestamp. Then deploy the new client. Until that first run,
new clients show unavailable. Keep the old document and old read rules while
old clients remain in use. The legacy name-bearing leaderboard and individual
`drill_attempts` are still publicly exposed, including historical Kid 11 rows.
No deployment is performed by this change.

Before restricting legacy reads, inventory all clients and cached/standalone
pages; design an authenticated teacher workflow with independently verified
class ownership, student membership and authorized access. For guest records,
identity and ownership cannot be established from client-supplied names or
class IDs: agree a trusted claim/migration process and an exception and recovery
path for unclaimable records with the classroom operators. Build and test the
replacement using representative historical data, prove teacher access and
isolation, migrate/verify coverage and obtain operator sign-off before closing
legacy reads. Account for direct REST clients and cached releases. Then retire
legacy aggregate access and remove the name-bearing document only after client
compatibility is confirmed. Rules tests in the Firestore emulator must cover
anonymous access, client writes, consent ownership, verified/revoked teachers,
class isolation, guest migration and rollback before any tightening. Validate
production state after an explicitly authorized deployment.

Teacher rankings additionally require a trusted server-side event pipeline,
verified owned classes and membership, a defined metric, an explicit opt-in
interface, and prompt revocation/removal including caches. Never attribute
unverified legacy events or treat the consent document alone as permission to
publish.
