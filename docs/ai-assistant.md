# Page assistant ("Nova") — Gemini chat on every page + the sphere

A floating AI orb (`PageAssistant.tsx`, mounted once in `App.tsx`) follows
every page, and the main-page sphere carries its own **Ask AI** button in
the intelligence overlay's telemetry plate (`IntelligenceOverlay.tsx`).
Both open the same chat panel: the sphere button dispatches the
`cmc:open-assistant` window event (`openAssistant()` in
`src/lib/pageAssistant.ts`), which the panel listens for.

## Model path — no API key in the page

The assistant reuses the pipeline the AI writing coach already ships
(`src/lib/aiCoach.ts`):

- **Firebase AI Logic** with the **Gemini Developer API** backend
  (default model `gemini-2.5-flash`, overridable with
  `VITE_AI_COACH_MODEL` at build time);
- **App Check** (reCAPTCHA Enterprise site key read from Firestore
  `site_config/ai` field `appCheckKey`, or `VITE_FIREBASE_APPCHECK_KEY`);
- the SDK is lazy-imported only when a visitor actually sends a message,
  so idle pages cost nothing.

Guard rails (in `pageAssistant.ts`): kid-safe system prompt (plain
English CEFR A2–B1, ~120-word answers, site page names, never invents
scores or asks for personal details), 20 questions per browser per day,
history trimmed to the last 12 messages / 1200 chars each, and the
conversation is **never persisted** — it lives in page state only. Model
failures are classified with the coach's `classifyAiFailure`: quota shows
the daily-limit note; app-check / not-enabled shows the honest
"not switched on yet" note instead of an error.

## Switching it on (owner, one time, Firebase console)

Same two steps the AI Coach needs — if Coach already works, Nova works:

1. **Build → AI Logic → Get started** → choose the **Gemini Developer
   API** backend (not Vertex) → enable it for the web app.
2. **Build → App Check → Apps** → register the web app with
   **reCAPTCHA Enterprise**, copy the site key, paste it into Firestore →
   `site_config/ai` → field `appCheckKey` (no rebuild needed).

Then open any page, tap the orb (bottom-right, above Quick Links), and
ask something. The AI Coach card's "Test connection" probe
(`probeAICoach`) verifies the same backend from the browser.

## Notes & limits

- Usage is capped per browser (`localStorage`), so the cap is a courtesy
  limit, not abuse-proofing. App Check is the real gate: only requests
  carrying a valid token from this web app reach the model.
- If abuse or bills ever appear, the upgrade path is a thin proxy in
  `functions/` holding the Gemini key server-side, with the panel calling
  it via `VITE_ASSISTANT_ENDPOINT`. The lib's generator seam
  (`askAssistant` deps) was designed for exactly that swap.
- The chat never sees student records, emails or scores — the only
  context sent is the current page hash/path. Prompts are processed by
  Google under Firebase AI Logic's terms.
