# CMC AI Core Memory

`getCoreMemory()` (`src/lib/coreMemory.ts`) is the Core's read-only point-in-time view. App consumers can also subscribe to `coreMemory` for changes. `null` means there is no verified observation to report; it is not a zero score, a missing skill, or a denial of access.

| Layer | Evidence | Retention |
| --- | --- | --- |
| Session | Actual arrivals, selections, resolved search topics, observed practice, active task, current pathway | Bounded tab storage. Active tasks and private scores are in memory only. An account change clears the previous actor's session. |
| Learning | Observed completion, measured results, actual skills practiced and review evidence, survey discoveries | Account-specific on this browser for attributable observations. Private Mini Mock results are never written to storage. Legacy device-wide achievements and expedition unlocks are labeled/session-only observations, not account entitlements. |
| Preferences | Repeat visits and activities, actual recommendation acceptance/dismissal | Account-specific on this browser, or tab-only for guests. Interests are limited to catalog worlds and learning skills with repeat evidence. |
| Universe | Destinations, world descriptions, activities, skills, linked routes, and known requirements | Read-only projection of the existing page, galaxy, game, and expedition catalogs. No personal data. Dark Matter has no route or invented unlock criteria. |

The memory uses the existing Universe events; it does not award XP, unlock routes, change navigation, or query classroom records. It never imports an unidentified browser's old Flight Log, scores, or progress into an account. Verified Firebase and confirmed Supabase accounts have separate storage namespaces; simultaneous identities are never merged. Verified Firebase standalone pages can hand off events in the same tab, only to the matching account. Unidentified standalone events remain in the original interaction journal, not in personal memory.

Searches record the selected/matched catalog topic or unknown; raw queries are not retained. The memory contains no names, emails, auth tokens, raw answers, sensitive-trait profiles, or cross-device sync. As with other local browser data, this is not a server-side access boundary. Choice and scores are observations, not proof of mastery or permission. Storage failures fall back to memory.

To add a memory category, add its fields and parser to the appropriate scoped store, a validated observation from an existing product surface, and an output in the snapshot. Keep catalog metadata separate from evidence about a user and define retention before connecting a new producer.
