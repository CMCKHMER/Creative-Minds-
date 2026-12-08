# CMC Voice Core application-pipeline integration report

## Scope and boundary

This change connects final, one-shot voice transcripts that resolve to an already-allowlisted application action to an acknowledging handler. It does **not** migrate the command palette's existing answer/search behavior: non-action palette voice replies still use the legacy `coreSpokenReply` composition and the current palette search/results flow. The Voice Core pipeline supplies the turn lifecycle and resolves whether an action applies; only an action-bearing resolution uses its typed application acknowledgement as the spoken/visible reply.

The existing `VOICE_ACTIONS` set and `VOICE_PAGES`/site page catalog remain the source of action and destination authority. The handler receives a typed action request, never transcript text. Navigation uses the existing hash route and confirms only when the route resolver observes the registered destination. No route, destination, registry entry, executor, external AI service, knowledge, personality behavior, or broad palette migration was added.

**Future integration point (not performed):** if the legacy palette is ever migrated, replace its answer/search composition behind the existing `CommandPalette` callback while keeping the typed handler boundary and route confirmation contract. That future work is explicitly out of scope here.

## Connected and unavailable actions

| Existing action | Current handler result |
| --- | --- |
| `NAVIGATE_PAGE` | Connected for destinations already in the Voice Pages registry; success is acknowledged after the app's hash route resolves to the registered page. Invalid or unregistered pages return `UNAVAILABLE`. |
| `NAVIGATE_HOME` | Connected through the same registered hash-route confirmation path. |
| `OPEN_HELP` | Connected to the existing command-palette open operation; already open is `NO_CHANGE`. |
| `CLOSE_PANEL` | Connected to the existing palette close callback; already closed is `NO_CHANGE`. Closing suppresses follow-up speech. |
| `SET_VOICE_MODE` | Connected to existing voice preferences for `ESSENTIAL`, `GUIDED`, and `SILENT`; invalid values are unavailable. |
| `STOP_SPEECH` | Connected to cancellation of the existing active browser speech utterance; no active speech returns `NO_CHANGE`. |
| `GO_BACK` | Unavailable: no actual app back-history action was found, so it is not emulated as “go home.” |
| `READ_PAGE_SUMMARY` | Unavailable: no existing action executor for this action was connected in this scope. The existing legacy page-answer behavior remains untouched. |

The typed acknowledgement statuses are `SUCCESS`, `FAILURE`, `NO_CHANGE`, `CLARIFICATION_REQUIRED`, `UNAVAILABLE`, and `CANCELED`. User-facing error text is deliberately generic/safe and does not include internal exceptions. A pending status line may appear while an action is running, but final success composition and speech wait for its acknowledgement. Muted mode keeps the response visible and suppresses audio.

## Inspected files

- `src/lib/voiceCore/types.ts`, `safeExecutor.ts`, `registries.ts`, `intentResolver.ts`, `pipeline.ts`, `responseComposer.ts`, and `voiceStateMachine.ts` — existing action contract, allowlist, page registry, resolution, final-turn lifecycle, and response behavior.
- `src/components/CommandPalette.tsx`, `src/hooks/useCoreVoiceConversation.ts`, and `src/App.tsx` — legacy palette voice path, recognition lifecycle, existing route callback and palette controls.
- `src/lib/sitePages.ts`, `src/lib/coreVoicePreferences.ts`, `src/lib/coreVoiceSelector.ts`, and `src/lib/coreSpokenReply.ts` — route resolution, existing voice settings/speech output, and legacy response composition.
- `src/tests/voiceCore.test.ts` and `src/tests/coreVoiceConversation.test.tsx` — existing pipeline and palette recognition coverage.

## Changed files

- `src/lib/voiceCore/types.ts` — typed acknowledgement/request/result and turn fields.
- `src/lib/voiceCore/safeExecutor.ts` — validated async handler boundary, request-ID/action-ID acknowledgement validation, safe failures, unavailable/clarification outcomes.
- `src/lib/voiceCore/applicationActionHandler.ts` — application action handler with registered destination checks, real app operation callbacks, result/no-op/unavailable/canceled acknowledgements, deduplication, cancellation, and timeout.
- `src/lib/voiceCore/registeredRouteNavigation.ts` — reusable registered destination navigation wrapper around the existing hashchange route behavior; rejects unknown targets and waits for route confirmation.
- `src/lib/voiceCore/intentResolver.ts` — extracts only recognized voice-mode values for the existing mode action.
- `src/lib/voiceCore/pipeline.ts` and `voiceStateMachine.ts` — pending action, async acknowledgement, stale-generation cancellation, response/playback lifecycle and reset-to-idle behavior.
- `src/lib/voiceCore/responseComposer.ts` — pending action text and acknowledgement-based final responses; preserves the existing response length policy.
- `src/components/CommandPalette.tsx` — connects action-bearing Voice Core turns to the handler and existing controls, waits for acknowledgement before final response/speech, retains the legacy response for non-action turns, and maintains visible muted responses.
- `src/App.tsx` — supplies the existing route resolver and `openPage` path to registered-route confirmation for both palette entry points.
- `src/hooks/useCoreVoiceConversation.ts` — delivers a final transcript before stopping recognition so the handler can begin the new turn without losing the transcript.
- `src/tests/voiceCore.test.ts`, `src/tests/coreVoiceConversation.test.tsx` — updated existing API callers and compatibility coverage.

## Created files

- `src/tests/voiceApplicationActionHandler.test.ts` — action outcome, allowlist, no-op, deduplication, timeout, cancellation, stale acknowledgement, muted/speech/lifecycle and full handler/pipeline tests.
- `src/tests/voiceActionRouteIntegration.test.ts` — jsdom hash-route integration test through Voice Core, the real registered-destination handler and the route-confirmation helper.
- `docs/voice-core-pipeline-integration-report.md` — this report.

## Verification

- `npm run typecheck` — **passed**.
- Focused Voice Core, palette voice, action-handler and route integration Vitest run — **passed: 4 files / 35 tests**. This includes the registered `pricing` destination through the real Voice Core resolver/pipeline, typed application handler, and jsdom hashchange route-confirmation helper; timeout, duplicate, canceled/stale actions, clarification, no-op and muted-output outcomes are covered.
- `npm test` — **passed: 170 files / 1,620 tests**. Output included existing canvas `getContext()` not-implemented notices and CSS tree iteration-limit notices; no tests failed.
- `npm run build` — **passed**. Existing build notices remain for classic scripts, runtime CSS paths, shared dynamic/static imports, and large chunks.
- Focused ESLint on changed source/tests — **0 errors, 9 warnings**. Warnings are existing React effect/memoization/hook warnings in `App.tsx`, `CommandPalette.tsx`, and the recognition hook, plus three existing explicit-`any` test warnings.
- `git diff --check` — **passed**.
- Actual browser UI/hash navigation outside jsdom — not manually tested.
- Physical microphone permission/input and physical device speech output — not tested. Recognition and speech-synthesis unit tests use browser API mocks; they do not establish device behavior.

## Limitations and readiness

The automated route integration exercises the real Voice Core resolver, action allowlist/handler, registered destination, route confirmation helper, and response lifecycle in jsdom. The final app wiring in `App.tsx` and browser navigation behavior still need a real-browser pass before claiming end-to-end browser readiness. Physical microphone and device speech-output checks remain separate and unverified. `GO_BACK` and `READ_PAGE_SUMMARY` remain unavailable rather than being represented as successful actions. The legacy palette path is intentionally not migrated.
