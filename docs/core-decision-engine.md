# CMC AI Core Decision Engine

The permanent voice and trust contract is documented in [Core personality](core-personality.md).

`decideCore(context, request)` is a pure, deterministic function. It returns a decision kind, a bounded reason code, and a typed action descriptor (or `null`). It has no write or navigation API. It uses the same Core Memory snapshot, public world catalog, live clearance facts, and survey that the application already maintains. It never queries class records or treats a memory of an unlock as permission.

| Decision | Evidence required |
| --- | --- |
| `CONTINUE` | A task is still open on the current surface. Old starts and incomplete history are not proof the task can resume. |
| `REVIEW` | The latest recorded attempt for an activity has actual missed answers and its destination is available. |
| `PRACTICE` | A matching request, recent completed practice, or repeated completion evidence for a known accessible activity. |
| `EXPLORE` | An explicitly selected destination, a connected available world, or a match for known learning interests. The Event Horizon briefing remains distinct from its archive. |
| `DISCOVER` | The live survey identifies a detectable uncharted signal. The action opens the correct map ring; only the existing scan control can chart it. |
| `UNLOCK` | An explicitly requested destination has a known clearance requirement. The only action is **View access**, never granting entry. |
| `CREATE` | A requested creative activity maps to an available Studio; no artifact is created automatically. |
| `NO_RECOMMENDATION` | Evidence or access is unresolved, no useful choice remains, or the signal is permanently sealed. |

The Core guide prioritizes explicit requests over personalized suggestions. Otherwise it tries an active task, review, practice, related exploration, then a live discovery signal, in that order. Recent feedback and repeatedly dismissed suggestions suppress proactive repeats, but do not block a direct request. The finder still supports ordinary search and the Star Atlas remains a catalog, not an automatic recommendation surface.

**Decision and language are separate.** The existing Core personality translates recognized reason codes to plain text. The iframe receives only presentation fields for its active selection and a request ID; no scores, personal memory, generated links, or executable actions are transmitted. The sphere's trusted handlers own confirmation, the existing application routes and gates own access, and the existing progress, grading, and achievement logic is unchanged. No model call is required.

## Confidence and “Why this?”

Every decision carries its target, confidence, and the evidence that actually selected it. **High** is reserved for a live open task or repeated recorded completions. **Medium** covers a recent completion, a recorded attempt with misses, a known requirement, or a catalog/learning connection. **Low** covers a bare destination selection, a detectable signal without personal backing, or insufficient evidence. Confidence is not a grade, prediction, or permission.

The Core guide and sphere explain confidence in plain language. **Why this?** describes only the winning evidence and distinguishes a map or catalog observation from recorded learning activity. When nothing supports a recommendation, the guide says so rather than filling the gap. The bridge sends only display text and confidence for the active request; it sends no raw scores, memory, or executable action and refreshes the response when the active account or decision context changes.

## Sphere presence

The existing Sphere renders a separate presentation clock (`cmc-core-presence.js`). A route selection draws its rings inward while listening; a correlated decision request energizes the neural web, and a visible recommendation releases one blue-white wave. These timings never delay the decision, the dialogue, or confirmation. Violet is reserved for discovery, gold for live progress awards, and amber for a sealed report or interrupted clearance path. A newly charted sector or confirmed clearance change sends one surge down the existing projected route when its destination is on screen. Locked paths end before the destination; they do not imply that clicking will unlock it.

With reduced motion, presence uses static tint, emphasis, and path treatment instead of travelling waves. The iframe exposes `data-core-presence` and a local `cmc-core-presencechange` event (`detail.state`) for future opt-in audio. It plays no audio and forwards no recommendation evidence or progress details to that hook. Live progress awards are not replayed from history; one may wait up to 30 seconds for the Sphere to become active, and scope changes discard it.
