# CMC AI Core Decision Engine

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

**Decision and language are separate.** The existing Core personality translates recognized reason codes to plain text. The iframe receives only the reason for its active selection and a request ID; no scores, personal memory, generated links, or executable actions are transmitted. The sphere's trusted handlers own confirmation, the existing application routes and gates own access, and the existing progress, grading, and achievement logic is unchanged. No model call is required.
