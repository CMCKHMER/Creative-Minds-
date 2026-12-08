# CMC Voice Core — browser readiness report

**Scope:** readiness inspection only. No Voice Core features, knowledge, personality, sphere redesign, or palette migration were added. The legacy palette answer/search path remains in place. The changes in this pass are limited to the development-only diagnostics panel and diagnostics state, a secure-context/permission-denial guard, and ensuring tab-hide speech cancellation completes the voice lifecycle.

## AUTOMATED VERIFIED

- TypeScript typecheck passed.
- Focused tests passed: **5 files / 38 tests** (`coreVoiceConversation`, `voiceCore`, `voiceApplicationActionHandler`, `voiceActionRouteIntegration`, and `voiceDiagnostics`), including visibility-triggered speech cancellation/lifecycle reset.
- These tests exercise the recognition hook and UI with **mocked** Recognition/SpeechSynthesis APIs, the registered-page route helper in jsdom, status rendering, cancellation/stale callback checks, timeout and response lifecycle. They do **not** exercise real microphone permission, speech recognition services, speakers, or physical audio.
- The diagnostics component renders the requested API/permission/state/route/action fields with unavailable/unknown values when browser capabilities are absent.
- Full suite passed: **171 files / 1,624 tests** (`npm test`). Existing jsdom canvas `getContext()` notices and CSS-tree iteration-limit warnings appeared; no tests failed.
- Production build passed. Vite reported existing non-fatal warnings about non-module script tags, missing runtime CSS paths, mixed static/dynamic imports, and large chunks.
- ESLint on the touched Voice Core files completed with **0 errors**. It reports 7 warnings, including existing effect-setState and memoization warnings plus explicit `any` in test helpers.
- Confirmed the development diagnostics panel heading is absent from the production `dist` bundle.

## CODE INSPECTION VERIFIED

### Recognition and microphone

- The app uses one-shot `SpeechRecognition` or `webkitSpeechRecognition` (`continuous = false`, `interimResults = true`, one alternative). The API itself mediates microphone acquisition when `start()` is called from the user’s Talk to Core click; this code does not call `getUserMedia` directly.
- Start is user-initiated, guarded against an already-live instance, and caught if `start()` throws. A 30-second timer cancels a session that never returns a final result. `no-speech`, `audio-capture`, `network`, permission-denied, no-match, timeout, and unsupported cases leave the typed palette available with explanatory status text.
- A denied `not-allowed` / `service-not-allowed` result blocks repeat start attempts for the mounted conversation and directs the user to site settings and reload. This prevents repeated prompting by this UI; changing site permission and reloading is required to retry.
- A final transcript is delivered before recognition cancellation. Recognition callbacks check that their instance is still the current one; cancellation clears timers, detaches callbacks, aborts the instance and ignores stale callbacks.
- Document visibility changes, scope changes, typing, repeated activation, palette disable/unmount, and a final result all cancel recognition. Effect cleanup removes the registered visibility/memory listeners.
- The app now refuses to start voice input when `window.isSecureContext` is explicitly false. HTTPS is required for normal deployed use; browsers treat localhost as a secure context.
- Microphone permission status in diagnostics is read-only via `navigator.permissions.query`. Permission status is advisory: some browsers do not support that query or may not expose the recognition provider’s permission state. The diagnostics panel does not request microphone access.

### Speech output and lifecycle

- Speech uses `window.speechSynthesis` and `SpeechSynthesisUtterance`; missing APIs and utterance errors preserve the visible response and expose a playback-unavailable notice.
- Utterance handlers are detached before `speechSynthesis.cancel()`. Speech is interrupted before a new recognition session; the 20-second output guard prevents indefinite playback state. Speech only starts after the pipeline has produced its final response; action responses use acknowledgement text, not optimistic success text.
- Silent mode suppresses speech while retaining visual responses. The speech synthesis effect cleanup cancels its utterance when its dependencies change or the component unmounts.
- A tab becoming hidden now cancels speech and completes the matching pipeline response to `IDLE`; this avoids leaving the state machine in `SPEAKING` after event handlers are intentionally detached.
- Window/document listeners are attached in effects and removed in cleanup. `App` selects a single shell branch at a time; each active palette instance cleans up its own listeners. Recognition requests do not auto-restart.

### Routing, platform, and diagnostics

- Navigation passes a registered page ID to the existing route callback and waits for hash-route confirmation. An already-current destination is a no-op acknowledgement, not another hash navigation. Transcript text is not converted into a route.
- Talk to Core is a 42px round button and starts recognition directly from its click handler, which is important for mobile user-activation policies. This is code inspection only; touch, permission prompts, and mobile browser API behavior remain unverified.
- Speech recognition availability is browser-dependent and may rely on browser-vendor services. A browser without either supported constructor gets a disabled mic control and typed fallback. Speech synthesis may be unavailable independently.
- The Voice Diagnostics panel is gated with `import.meta.env.DEV`; it is not part of normal production UI. It reports Recognition API, Speech Synthesis, Microphone Permission, Recognition State, Speech State, current mode, registered page, route, last transcript, resolved intent/destination, last action ID/acknowledgement, and last recognition error.
- Mobile browser concerns requiring device checks include API presence/prefix, permission UX, resuming after app/background changes, speech-synthesis autoplay/user-activation policy, and whether the selected/default voice actually plays. No Android/iOS support claim is made.

## MANUAL DESKTOP TEST REQUIRED

Use a current Chromium desktop browser over HTTPS (or localhost) with the **development** build so the diagnostics panel is available. Open the palette and expand **Voice diagnostics (development only)**. Keep the panel visible for tests below. For each test, confirm the Recognition State returns to `IDLE` after the turn or cancellation.

1. **Microphone permission and transcript** — Activate **Talk to Core**. On a fresh permission state, confirm the browser prompt appears; allow it. Say **“Open Khmer History.”** Confirm the typed transcript in the input and diagnostics’ Last Final Transcript. Confirm the permission/API rows reflect what that browser reports.
2. **Real navigation / acknowledgement ordering** — Starting from another registered page, say **“Open Khmer History.”** Confirm the route changes once. Watch the reply: it must not announce success until the page hash/route changes and the handler acknowledges it. Diagnostics should show `NAVIGATE_PAGE`, a `SUCCESS` acknowledgement, and the Khmer History destination.
3. **Already there** — While on Khmer History, say **“Open Khmer History.”** Confirm no reload and no duplicate route transition; expect “You’re already on Khmer History.” and a `NO_CHANGE` acknowledgement.
4. **Natural variations** — From another registered page, try separately: **“Open Khmer History.”**, **“Take me to Khmer History.”**, **“Show me Khmer History.”**, **“Go to science.”**, and **“Open games.”** Confirm each recognized destination is in the registered page catalog and each actual route change is acknowledged once. Record any exact phrase that does not resolve.
5. **Interruption** — Start a response that is visibly and audibly speaking, then activate Talk to Core. Confirm the old speech stops before recognition opens; complete a second command and confirm only the new response remains.
6. **Rapid activation** — Press Talk to Core several times quickly. Confirm only one recognition session is active, at most one route change occurs, and there are no overlapping or duplicated responses/speech. Recognition should eventually return to `IDLE`.
7. **Mute** — Select **Silent**, then issue a valid navigation command. Confirm route and visible acknowledgement still work, no speech is heard, and diagnostics show `SILENT` and eventual `IDLE`.
8. **Denied microphone** — In browser site settings, reset microphone permission, click Talk to Core and deny the prompt. Confirm the UI explains denial, typed interaction still works, the permission/error diagnostics update, and clicking Talk again does not create another recognition instance/prompt. To retry, grant permission in site settings and reload.
9. **Unclear and unknown requests** — Say **“Open…”** and separately an unregistered request. Confirm neither guesses or claims action success; any clarification/no-match response is visible and the state returns to `IDLE`.
10. **Speech output consistency** — For a successful, a no-op, and a failed/unavailable action, compare visible reply with audio. Confirm no overlap, mute suppression, interruption, and that success speech follows acknowledgement only. If browser speech is blocked, confirm the text remains visible and playback failure is reported.
11. **Visibility and lifecycle** — While a response is speaking, switch tabs or minimize the browser and return. Confirm speech stops and diagnostics show `IDLE`, not a stranded `SPEAKING` state. Also close/unmount the palette while listening and verify recognition stops; reopen and make sure no old callback or duplicate listener acts.
12. **HTTPS / unsupported fallback** — Confirm the deployed test page uses HTTPS. If testing an insecure non-local page, confirm voice input refuses to start with an HTTPS explanation. In a browser without Recognition support, confirm the mic is unavailable and typed palette behavior still works.

## MANUAL MOBILE TEST REQUIRED

Perform on physical devices; desktop emulation is not a substitute.

- **Android:** test current Chrome and the target browser (including Samsung Internet if supported by the product). Check touch activation, first-use permission, denial/reload recovery, foreground/background cancellation, route transitions, rapid taps, mute, and speech output.
- **iOS/iPadOS:** test current Safari and any in-app browser you intend to support. Verify whether `SpeechRecognition` or `webkitSpeechRecognition` exists at all, whether the system permission flow is shown, and whether playback requires renewed user interaction after asynchronous acknowledgement. Confirm backgrounding cancels and no stale callbacks resume.
- For both platforms, inspect the 42px microphone target, keyboard dismissal/focus behavior, route presentation, and whether the browser’s native recognition/synthesis voice matches visible text. **Do not treat the browser’s desktop/mobile emulator as a mobile microphone test.**

## PHYSICAL MICROPHONE TEST REQUIRED

No physical microphone, browser permission prompt, or speech recognition provider was exercised in this environment. Complete checklist steps 1, 4, 6, 8, 9, and 11 on an actual desktop with a microphone; repeat the relevant steps on physical Android/iOS devices before asserting device support.

## PHYSICAL AUDIO TEST REQUIRED

No speakers, headset, hardware mute, or real speech synthesis output was exercised. Complete steps 5, 6, 7, 10, and 11 on actual desktop and mobile audio devices. Verify interruption, no overlap, voice selection, and volume/privacy in the device/browser you intend to support.

## BLOCKERS

- **Browser/device readiness is not yet passed.** This sandbox can run code and automated tests but cannot exercise a physical microphone, permission prompt, speakers, or device audio. The manual desktop, mobile, physical microphone and physical audio sections remain required.
- The Permissions API may report `UNKNOWN`; it is not authoritative for the recognition service. Follow the browser prompt/error plus the actual manual test, not the diagnostic label alone.
- SpeechRecognition and speechSynthesis support/behavior vary by browser and OS. In particular, mobile support and speech output after asynchronous action acknowledgement remain unknown until physical tests are complete.
- The developer diagnostics panel is intentionally absent in production; diagnostics values are not user-facing production observability.

## Short manual sequence

On HTTPS desktop, open the palette and diagnostics, allow the mic, say **“Open Khmer History”**, repeat it while already there, then try **“Go to science.”** Switch to Silent and repeat one navigation. Interrupt an audible reply with Talk to Core, test a denied permission in site settings, and finally switch tabs during speech. Confirm correct route/acknowledgement and `IDLE` after each. Repeat microphone/audio checks on physical Android/iOS before making mobile claims.
