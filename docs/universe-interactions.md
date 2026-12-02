# CMC Universe interaction contract

The Core's read-only context is `getCoreInteractionContext()` / `subscribeCoreInteractions()` in `src/lib/universeInteractions.ts`. Its runtime (`public/assets/js/cmc-universe-interactions.js`) keeps the latest 64 events in tab `sessionStorage`, with an in-memory fallback. This lets the standalone bridge and TOEFL pages hand context back to the React app in the same tab without adding a database. It is not an access log, cross-device history, or source of progress or authorization.

Each event contains `type`, a stable `target` ID, a `source`, and a runtime-generated `at` timestamp. Keep labels, prompts, scores, user IDs, credentials and URLs out of payloads. Consumers can read the latest event, last selection, last arrival, and recent history. React subscribes to the same store already used by static pages. Reporting must remain non-blocking and must not invoke navigation, progress updates, or permission changes.

| Events | Report from |
| --- | --- |
| `destination_selected`, `destination_entered` | An actual activation, then a resolved app route or standalone arrival. The map plots before travel; canceling flight yields no arrival. Same-page controls do not create a second arrival. |
| `destination_locked`, `destination_unlocked` | Existing map previews, access screens/transitions, charted sectors, or expedition readiness. The open reason belongs to the producer (`source`); a charted world is not an entitlement. |
| `unknown_signal_discovered`, `artifact_discovered` | The existing survey confirms a first scan, Echo decode, or first recovery. Re-reading a dossier does not rediscover it. |
| `lesson_started`, `lesson_completed`, `assessment_completed` | Existing workbook open and successful submission, and Mini Mock / standalone TOEFL completion hooks. Do not infer a completion from clicking a link, viewing a score sheet, or previewing an assessment. |
| `achievement_unlocked` | The existing progress provider has committed a newly earned achievement. Stored badges are not replayed as new. |
| `recommendation_accepted`, `recommendation_dismissed` | Existing curated Core results, when chosen or explicitly closed without choosing. Ordinary catalog hits, recent links and Atlas browsing are not recommendations. |

For future ring worlds, add a stable machine ID to the existing map catalog and use its shared plotting path. A truly sealed object may report selection/lock, but must not be given a route just to report those events. The parent accepts map events only from the registered same-origin iframe and does not accept arrivals or learning events from that channel. Mount a new standalone page's recorder only where its real access/arrival lifecycle is known.

## Core route dialogue

The home sphere, its orbit map, linked artifacts, and the home Core/Atlas finder hand a destination to the same projected HUD in `public/hologram-navigation.html`. A selection does not start a flight. The primary action confirms entry, opens the destination's existing access screen, or opens a non-travel signal report. Escape and the dismiss control clear the route; a new selection replaces it. Direct links and navigation elsewhere retain their existing behavior.

`public/assets/js/cmc-core-dialogue.js` resolves short, curated copy from the selected destination and the existing presentation state (account clearance, charted signals, and expedition crossings). It neither grants permissions nor writes progress. Optional suggestions are local and do not assume a learner's history. Sealed Dark Matter has no travel action, and the Event Horizon briefing is separate from its gated archive. The same-origin iframe bridge still forwards interaction observations, and the host retains flight and arrival handling. No model call or additional storage is needed.
