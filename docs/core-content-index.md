# Core content index and recommendation checks

`src/lib/coreContent.ts` builds an immutable, namespaced index from the application's own registries and graph. It does not infer a learner's level or permission. `readContentIndex` projects current status and scoped observed completion without persisting a second user profile; missing completion is **unknown**, not incomplete. Titles and routes come from the current catalog, and unavailable duration, level and update dates remain null.

## Audit and boundaries

- Learning Games use `LEARNING_GAMES` (including their stated levels and durations); full activities require a verified CMC account, even where the app offers a limited guest sample.
- Brain Lounge cartridges use `BRAIN_GAMES`: live, locally implemented cartridges require an active account; reserved bays are unavailable and external games remain unknown. Locally hosted Learning Games paths are checked in tests; externally hosted games remain unknown.
- Interactive readers are included only where their workbook exists in the Reading Room JSON catalog. The room itself loads that catalog at runtime. Survey discovery and account status are checked independently.
- TOEFL Junior packs use `TOEFL_JUNIOR_ASSESSMENTS`; mini-mock, iBT sections and speaking practice are from the graph. The iBT sections open the mock's entry page, not a deep link to a particular section.
- Teacher resources are the intersection of `RESOURCE_CATALOG` and `CLASSROOM_ASSIGNMENTS`; previews require an active account. Teacher-only answer keys are not recommendations.
- Student materials and Kid pathways come from `KID_GRADE_RESOURCES`; teacher-shared homework remains unknown because the Core has no authoritative live sharing state. External hosted links are also unknown. Planned grades are unavailable.
- AI Academy demo tabs are actual browser-only demonstrations, not working AI services. AI roadmap cards are indexed as unavailable rather than advertised as working features.
- Graph lessons without a verified entry route (including World Class units), achievements, artifacts and learning areas are inventoried as unknown/non-recommendable. A discovered artifact or charted signal is not an access grant. Destination entries are navigation facts, not proof that all materials inside are accessible.

`contentStatus` requires a valid catalog route, current known permission, satisfied recognized prerequisites and a known available item. Unknown requirements fail closed. Existing selected-route and access/expedition/survey actions remain application-controlled navigation; they are not claims that individual contents are unlocked. Exact content suggestions navigate to the existing destination; where the app has no deep link, the user chooses the named item there.

`validateContentIndex` checks duplicates, missing graph-backed content, invalid catalog routes, removed IDs in scoped memory, and stale or locked content recommendations. The validator returns structured issue codes for diagnostic consumers. Source-file tests check the local student links and assignment registry; they cannot prove an external deployment or a network service is reachable. The static catalog is refreshed on a new application deployment/reload, not by a live remote content API. Dynamic teacher sharing and remote availability remain unknown and are excluded. Content additions should update their authoritative registry and tests; graph-only or remembered IDs cannot create recommendable activities.

The palette recomputes recommendations at activation and compares the content ID, title and route, so a changed account, catalog or permission does not execute an old content suggestion. This is defense in depth: the destination itself still enforces its own permissions and state.
