# Unknown Signal discovery

The Galaxy survey uses the site's existing three hidden map sectors. It does not invent a new destination or change application access. A signal is a fictional map presentation, not a measured radio transmission or an assessment of the learner.

## State and flow

`makeSurvey` in `public/assets/js/cmc-galaxy-worlds.js` owns the state. Its existing ordered `nextSignal()` determines which marker can be detected. Later signals are `UNDETECTED`; the next is `DETECTED`. Each deliberate marker activation advances through `ANALYZING`, `PARTIALLY_DECODED` and `COORDINATES_FOUND`. At coordinates, a separate activation calls `scan`: only the current, fully resolved signal is charted. Then `WORLD_DISCOVERED` is derived from the existing charted list, the marker gives way to the actual celestial destination, and the next marker becomes detectable. The visual emergence uses the existing reduced-motion-aware planet transition. Core's state-specific messages are presentation-only (`CMCCoreDialogue.signal`), not transitions, model-generated decisions or permission checks.

Survey state is browser/device-local and stored with the existing `cmc-galaxy-survey-v1` survey, not account memory. Old saves with charted sectors continue to work. Intermediate progress is validated against the current known signal and state range; reloads and other tabs can resume it. If storage is blocked it works in memory for that page session. Map discoveries may be forgotten when browser data is cleared. No timer, background task, or new claim about user learning is involved.

Charting and access are distinct: `WORLD_DISCOVERED` means map coordinates are charted, **not** that protected content is unlocked. Existing destination gates and any expedition logic continue to decide access. The `UNLOCKED` dialogue wording is reserved for a future caller that has an authoritative access confirmation; the survey never returns or displays that state on its own. Dark Matter remains a sealed report without a route. Existing standalone links and application access checks are unchanged by this presentation system.

For future signals, add actual destinations to the existing Galaxy catalog and implement their own real application gates. `signalState` only accepts signal routes listed there and charting remains ordered. Do not treat browser storage, a dialogue message, or graph relationships as authorization. Tests in `galaxyLearningSurfaces.test.ts` and `coreDialogue.test.ts` cover stages, ordering, reload, blocked storage, old saves, and voice boundaries.
