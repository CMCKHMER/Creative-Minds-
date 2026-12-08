# CMC Voice Core (first pass)

This folder separates the reusable voice turn pipeline from the existing CMC Sphere / Command Palette experience. The first integration uses the existing `useCoreVoiceConversation` recognition hook and leaves `coreSpokenReply`, typed search, result review, route selection, and the sphere's visual behavior in place.

## Modules

- `types.ts` — public state, context, resolution, and action contracts.
- `voiceStateMachine.ts` — guarded transitions through the single voice state set.
- `normalization.ts` — matching-only normalization, reusing CMC vocabulary while protecting Khmer combining-mark runs. `preserveOriginalTranscript` is for UI text; matching text must never replace the visible transcript.
- `registries.ts` — known `SITE_PAGES` and allowlisted intent/action IDs. The admin-users page is intentionally omitted from the general voice registry.
- `intentResolver.ts` and `contextResolver.ts` — typed intent/category classification, confidence and candidate ranking, and short-lived registered-page references.
- `safeExecutor.ts` — validates the action and destination before calling an injected handler. A reported success requires the handler to return `true`; no route comes from transcript text.
- `responseComposer.ts` — approved page descriptions/help and existing catalog-grounded reply reuse; text remains visible in all modes.
- `speechOutput.ts` — optional cancellable speech synthesis helper; it never stores audio or transcripts.
- `languageResources.ts` — separated English and Khmer UI resource strings. Current speech replies/catalog data remain primarily English.
- `modeAdapter.ts` — maps the public `GUIDED` spelling to the existing persisted preference value `GUIDE` without changing stored user settings.
- `pipeline.ts` — final-turn deduplication, state coordination, and response composition. Interim text is returned for display only.

## First-pass behavior and boundaries

- The existing mic remains explicit push-to-talk, one-shot recognition. Only final transcripts enter the pipeline; the existing hook retains interim text for review, handles browser/mic errors and timeout, and offers typed fallback.
- The Command Palette displays the classified request type/state while keeping its existing catalog reply and result list. Choosing a result remains a deliberate user action; the first integration does **not** auto-navigate or wire new sphere-node actions.
- Initial route candidates come only from the existing `SITE_PAGES` registry (excluding `users-admin`). The existing app continues to own actual route handling and access control. Standalone exhibit destinations outside `SITE_PAGES` are not added to this registry in this pass.
- Categories distinguish navigation, page questions, local search, help, exploration, accessibility, voice controls, system status, and panel commands. Unrecognized text stays unknown; no generated commands, routes, or factual answers are executed.
- Response preference controls remain device/account scoped through `coreVoicePreferences`. The visible labels are Essential, Guided, and Silent; `GUIDED` adapts to legacy `GUIDE`. Silent still shows a concise visible response. Guided speech is slower; Essential keeps the established concise catalog response.
- Conversation reference state is in memory only and follows the existing Command Palette turn reset/scope-change behavior. This feature adds no audio capture, transcript logging, or permanent transcript store.
- Existing accessibility semantics and reduced-motion policies remain. The new mode selector uses pressed states and wraps on small screens; no sphere graphics or unrelated page layouts were changed.

## Verification

Focused tests cover allowlisted navigation resolution, page-grounded answers, final-only/deduplicated turns, handler-confirmed execution, invalid route rejection, mode compatibility, Khmer normalization, and visible Silent responses. Run `npm run typecheck` and the focused voice tests when extending this pipeline.
