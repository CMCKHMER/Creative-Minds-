# CMC Voice Core — Development Test Report

**Date:** 2026-12-06 (UTC)  
**Scope:** Existing recognition, transcript/intent pipeline, safe executor, response controls, and sphere-presence lifecycle only. No new knowledge sources, chatbot service, or unrelated UI changes were added.

## Outcome summary

| Requested area | Outcome | Evidence / limitation |
|---|---|---|
| Recognition and transcript lifecycle | **PASS** (simulated) | React/jsdom tests cover explicit one-shot start, interim text remaining editable, final transcript delivery, latest callback use, stale-result rejection, cancellation on typing/account-scope change, permission/no-speech/audio-capture/network errors, and unsupported-browser fallback. No real microphone was used. |
| Transcript display and normalization | **PASS** | Original visible transcript is preserved while matching normalization is applied; English route phrases and Khmer normalization are covered. The transcript remains editable before a user chooses a destination. |
| Intent and context resolution | **PASS** (focused cases) | Tests cover natural route phrasings, page-grounded questions, a registered recent-destination reference, unknown input, incomplete navigation, and an ambiguous partial destination. This is not exhaustive coverage of every alias or every site route. |
| Safe action selection/execution | **PARTIAL** | Executor tests pass for registered targets, handler acknowledgement, rejected invalid routes, and the previously omitted `CLOSE_PANEL` registration. **CommandPalette does not pass an `onAction` handler**, so a spoken request is classified but not executed by the pipeline. The existing palette keeps deliberate result selection; the application navigation callback returns `void`, so safe success cannot be acknowledged from that boundary. No navigation bypass was introduced. |
| Visible/audio response and voice modes | **PARTIAL** | Tests verify visible response in Silent mode, no speech when muted, matching visible/audio caption in the existing reply path, synthesis-error fallback, cancellation/interruption, and persisted preference behavior. **The palette still composes its displayed/spoken reply via the legacy `coreSpokenReply` path instead of using `turn.response` from Voice Core.** The pipeline composer is unit-tested, but it is not the actual UI response source. |
| Sphere state lifecycle and return to idle | **PASS** for the tested sphere-presence controller; **PARTIAL** for Voice Core’s internal state | The existing public presence controller tests bounded LISTENING/THINKING/recommendation, speech lifecycle, warning/lock/unlock and ambient cues returning to IDLE. Those tests run the shipped controller in a VM with a fake clock. Voice Core’s per-turn state remains at its outcome until another transition/reset; its lifecycle is not connected to the sphere’s actual audio completion. |
| Real browser/device end-to-end | **NOT AVAILABLE** | No browser with a physical microphone, permission prompt, acoustic input, or device speech synthesis was exercised. Automated recognition/synthesis are mocked; simulated state tests do not establish visual rendering or hardware behavior. |

## Defects found and fixes applied

1. **Incomplete navigation could be treated as a valid route request.** A bare “open” matched the generic navigation cue and could inherit a spurious page match from a page summary. It now returns a low-confidence clarification (“Which page should I open?”), clears incidental candidates, and does not invoke an action handler.
2. **Ambiguous fuzzy navigation could inherit HIGH confidence from the generic word “open”.** For explicit navigation without an exact page match, multiple partial destination candidates now trigger clarification instead of a guessed destination.
3. **`CLOSE_PANEL` was declared as an intent/action type but omitted from the executor allowlist.** It is now registered; execution still requires a caller-provided handler acknowledgement.

Regression coverage was added for these cases, route phrasings, contextual references, similar destination candidates, microphone error recovery, repeated activation/interruption, and speech-output fallback.

## Test execution

- Focused voice and sphere-presence suites: **24 tests passed** (`voiceCore.test.ts`, `coreVoiceConversation.test.tsx`, `corePresence.test.ts`).
- Full repository suite: **168 test files, 1,604 tests passed** (`npm test`). The run emitted existing jsdom canvas-context and CSS-tree iteration warnings; no test failed.
- TypeScript: **PASS** (`npm run typecheck`).
- Production build: **PASS** (`npm run build`). Existing Vite warnings remain for non-module scripts, deferred CSS paths, chunk-size guidance, and mixed static/dynamic imports. Generated `dist/` outputs were restored/cleaned after the check.
- Focused ESLint: **PASS with 3 existing `no-explicit-any` warnings** in the recognition mock in `coreVoiceConversation.test.tsx`; no lint errors.
- `git diff --check`: **PASS**.

## **VOICE CORE READY FOR NEXT PHASE**

Only the capabilities that passed in automated tests are listed:

- Finalized transcript processing with display-only interim text and duplicate-turn rejection.
- English/Khmer transcript normalization while preserving the visible original transcript.
- Registered-page matching, approved page summaries, registered recent-page references, and cautious clarification for incomplete/ambiguous route requests.
- Executor allowlisting and invalid-route rejection when a handler is supplied; execution success requires handler acknowledgement.
- Silent mode keeps a visible response and suppresses speech; speech errors retain the visible response, and repeated activation can interrupt current output.
- The existing sphere-presence controller’s tested bounded cues return to IDLE after their lifecycle.

**Not represented as ready:** automatic voice-driven navigation/action integration, use of Voice Core’s composed response as the actual palette response, real browser/device recognition, physical microphone permissions, or hardware speech synthesis. Those remain explicit limitations of this test pass.
