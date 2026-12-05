# Dependency security audit — 2026-12-05

## Scope and results

The root `npm audit` (including development dependencies) reports **0 critical, 0 high and 13 moderate affected packages** after the local tar fix. The 13 are `@google-cloud/pubsub`, `@opentelemetry/core`, `archiver`, `archiver-utils`, `exegesis`, `firebase-tools`, `gaxios`, `gcp-metadata`, `glob`, `google-gax`, `rimraf`, `uuid`, and `zip-stream`. Several are dependency-chain findings rather than separate direct advisories. `npm audit --omit=dev` at the root and `npm audit` in `functions/` each report zero vulnerabilities. These results reflect the registry advisory data available at audit time, not proof of overall security.

The high-severity `tar` findings affected an optional `re2 → node-gyp → tar` development dependency chain. The direct Firebase CLI tar override did not cover node-gyp. A temporary, locally vendored node-gyp 13.1.0 compatibility patch uses tar 8 and adapts streaming extraction to its new API. See `vendor/node-gyp/CMC-PATCH.md`. The regression test checks local archive extraction, streamed extraction, and checksum rejection, and checks the lockfile for old tar versions. The npm override uses a relative path based on the current dependency layout; review and test it whenever that layout changes.

The remaining moderate advisories have not been dismissed. Suggested `npm audit fix --force` changes include a major Firebase CLI downgrade and are not assumed safe. Fixes need dependency-by-dependency compatibility evaluation. GitHub Dependabot alert status could not be independently verified with the available permissions; alerts should only be considered resolved after GitHub rescans the merged lockfile.

This audit is not a complete security certification. In particular, client-published teacher answers and unverified live Firebase authorization remain separate concerns described in `teacher-command-security.md`. Firestore emulator tests could not be run locally because its download host is unreachable, although the merged rules-test fix passed CI. No changes here deploy Firebase rules or remove previously exposed content.
