# CMC Living Brain functional verification

## Result

**PASS with warnings.** The deterministic Core loop, access boundaries and tested navigation paths work in the local build. One confirmed failure was fixed: if the optional Core dialogue script failed to load inside the Sphere, map initialization/navigation could fail. The Sphere now uses a minimal local fallback that preserves its existing controls and access checks; it does not make decisions or grant access. Its normal dialogue is unchanged when the script loads. No feature or visual redesign was added for this audit.

This is not proof of every route, browser, device, network failure, backend or production account configuration. Account-switch tests use the actual Core memory store with simulated account identities, not live Firebase/Supabase sign-in. The browser checks use Chromium with synthetic, schema-valid interaction events and same-origin bridge messages; they do not claim a real student completed an activity.

## Scenarios

| # | Scenario | Result | Evidence and limitations |
| --- | --- | --- | --- |
| 1 | New user, no activity | **PASS** | `coreDecision.test.ts` and `coreIntegration.test.ts`: no unsupported proactive recommendation, low/no evidence. A live map signal may still be offered as map evidence, not learning history. |
| 2 | Returning user, progress | **PASS (simulated)** | `coreAudit.test.ts` recreates the store over saved account storage; completion and feedback survive. Device-wide progression is deliberately separate from user memory. |
| 3 | Select unlocked world | **PASS** | Real route IDs and explicit selections tested in `coreAudit.test.ts`; browser test navigates to Games Planet with the dialogue file blocked. |
| 4 | Select locked world | **PASS** | Decision and browser checks show **View access**, not a grant. Destination application gates remain authoritative. |
| 5 | Accept recommendation | **PASS** | `coreFeedbackUI.test.tsx` verifies the real CTA opens the actual games route and does not fabricate an explicit rating. The application still records actual arrival and completion separately. |
| 6 | Dismiss recommendation | **PASS** | Closing the finder creates no negative rating; explicit **Not for me** records a rating without navigation. Repeated ratings, not one dismissal, affect ranking. |
| 7 | Refresh browser | **PASS (scoped)** | Store recreation restores scoped completion/feedback and clears the live task; Chromium reload retains a charted signal. Same-owner tab history is intentionally retained on refresh. |
| 8 | Sign out and sign back in | **PASS (simulated)** | Scope transition tests clear volatile session data, invalidate same-store identity callbacks and restore the original account's device-local memory. Live authentication providers were not exercised. |
| 9 | Two accounts, same device | **PASS (simulated)** | Firebase and Supabase/account IDs are separate namespaces; `coreMemory.test.ts`, `coreAudit.test.ts` and `coreIntegration.test.ts` test no cross-account learning or feedback. This is browser-local storage, not server-side access control. |
| 10 | Missing/incomplete progress | **PASS** | Invalid counts and incomplete feedback are discarded; no completion or recommendation is inferred (`coreAudit.test.ts`). |
| 11 | Slow/failed AI response | **PASS with limitation** | The Core has no remote AI response in this flow. `corePresence.test.ts` tests unanswered requests expiring to IDLE; Chromium injects a delayed stale bridge response after rapid selections and confirms it is ignored. This is not a latency test of an external model. |
| 12 | AI service unavailable | **PASS with limitation** | No remote AI service is used by Core recommendations. Chromium blocks the local dialogue file and verifies fallback keyboard navigation and signal charting; no external provider outage was tested. |
| 13 | Rapid selection | **PASS** | Chromium changes destinations quickly, injects an old correlated response, and verifies the last route and dialogue remain current. Four bridge requests were observed in the tested sequence; the harness checks a bounded upper limit and no refresh loop. |
| 14 | Mobile | **PASS (emulated)** | Chromium at 390×844 with reduced motion: evidence, rapid selection, stale response, locked route and keyboard checks. Physical touch devices and assistive technology were not tested. |
| 15 | Keyboard | **PASS (targeted)** | Chromium uses Enter to dismiss the dialogue and to open a destination when the voice file is unavailable. Complete keyboard and screen-reader accessibility across every page was not audited. |

## Connections and confirmations

- **Selections and events:** `universeInteractions.test.ts` checks schema validation, observer isolation and same-turn anchor/React selection coalescing. `coreAudit.test.ts` verifies duplicate immediate completion observations do not double-count in Core memory. **WARNING:** the general event journal does not guarantee exactly-once delivery for every possible producer or across tabs; do not interpret this limited check as a global deduplication guarantee.
- **Session, persistent, learning and preference memory:** scoped storage and guest/session handling are tested as above. **WARNING:** account memory is device-local, not cross-device sync. Browser storage can be blocked or cleared; in that case persistence is not guaranteed. Device-level XP, achievements and expedition state are not account-owned evidence and must not be used as permission.
- **Knowledge graph and real content:** `universeGraph.test.ts` checks sourced endpoints, real activity mappings, unknown routes, unsupported unlocks and extensibility; `coreDecision.test.ts` checks the graph-fed decision. Real account/server availability for every destination was not exhaustively exercised.
- **Decision, confidence and dialogue:** `coreDecision.test.ts` and `coreDialogue.test.ts` cover no evidence, selection, known misses, repeat observations, confidence and locked/unknown states. The dialogue formats decisions, not actions; no model calls occur in this recommendation flow.
- **Sphere visual state:** `corePresence.test.ts` covers correlated responses, stale results, lock state, expiry and return to IDLE. A real locked cue intentionally remains LOCKED while the access dialogue is open; it returns to IDLE when canceled. Browser checks cover desktop and reduced motion, not every GPU or animation state.
- **Navigation, gates and signals:** `coreAudit.test.ts`, `coreDialogue.test.ts` and `galaxyLearningSurfaces.test.ts` cover route/access policy, sequential signal state, persistence and survey/permission separation. Browser checks verify a blocked dialogue script does not stop a public route or signal flow. Protected destinations still enforce their own gates.
- **Feedback:** `coreFeedbackUI.test.tsx` and `coreDecision.test.ts` verify explicit ratings, no accidental rating on close or navigation, bounded feedback patterns and direct-request override.
- **Cancellation, loops and requests:** request IDs and route checks reject the injected stale response. The tested browser sequence produces four bridge requests and no observed loop; deterministic local code has no external AI requests. **WARNING:** finite testing cannot prove absence of all loops or duplicates in every future integration.

## Findings and recommended fixes

| Status | Finding | Action |
| --- | --- | --- |
| **FAIL → FIXED → PASS** | Missing local `cmc-core-dialogue.js` caused Sphere controls/signal UI to depend on a missing voice object. | Added a minimal display-only fallback; blocked-file browser test passed. |
| **PASS** | Existing Phase 12 fixes refresh Sphere context after memory changes, coalesce same-turn updates, cancel stale replies, and avoid a recommendation cue for a bare selection. | Retain correlation, scope reset and cleanup tests. |
| **WARNING** | Scoped memory is browser-local; device-wide progress is intentionally separate. | Explain retention to users; never use it as an entitlement. Add verified backend sync only as a separately designed feature. |
| **WARNING** | Live provider sign-out/sign-in, two real accounts, real AI outages, physical mobile devices and screen readers were not tested. | Run a staging acceptance pass with test accounts and assistive technology before claiming production-wide verification. |
| **WARNING** | General interaction journal is not a globally exactly-once event system. | If future consumers require exactly-once semantics, design event IDs and deduplication with clear producer/retention boundaries. |
| **WARNING** | Production build reports existing chunks larger than 900 kB. | Profile on representative mobile hardware and consider code splitting separately; no redesign was performed in this audit. |

## Reproduction and final run

- `npm run typecheck` — PASS.
- `npm run test -- --testTimeout 15000` — **1,392 tests / 118 files passed**.
- `npm run build -- --outDir /tmp/cmc-phase13-build --emptyOutDir` — PASS, existing >900 kB chunk warning.
- `git diff --check` — PASS.
- `scripts/audit-living-brain.cjs` — PASS at 1280×800 and 390×844/reduced-motion; blocked dialogue file, signal chart/reload and keyboard destination navigation also passed. Start the dev server on `0.0.0.0`; install `playwright-core` and `@sparticuz/chromium@131.0.1` outside the repository, set `NODE_PATH` to that external `node_modules`, and set `LD_LIBRARY_PATH` to Chromium's extracted AL2023 `lib` directory if required. `CMC_AUDIT_BASE` overrides the default `http://127.0.0.1:5173`. The tests use synthetic observations and do not require production credentials.
