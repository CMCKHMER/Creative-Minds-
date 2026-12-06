# Ticker activity and teacher rankings

The public ticker displays anonymous totals from the scheduled
`ticker_stats/latest` document. “Recorded practice submissions today” and
“recorded practice submissions in the last 7 days” count non-assignment
`drill_attempts` rows (`drillsToday` and `drillsThisWeek` in the ICT
day/rolling-7-day windows); “total recorded public submissions” reports the
exact all-time `drill_attempts` count (`totalDrills`); “public assignment
submissions” counts rows with `drillSource: assignment` in the seven-day
rollup. None of these include private invite attempts (`invite_attempts`) or
every kind of classroom activity. The existing `activeStudents` rollup
deduplicates by display name, not authenticated identity, so it is not
displayed as a count of people. The ticker never queries individual attempts or
shows student names or scores. If the rollup is stale (older than 20 minutes),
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
