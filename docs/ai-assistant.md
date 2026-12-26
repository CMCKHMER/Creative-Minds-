# Page assistant ("Nova") — Gemini chat on every page + the sphere

A floating AI orb (`PageAssistant.tsx`, mounted once in `App.tsx`) follows
every page, and the main-page sphere carries its own **Ask AI** button in
the intelligence overlay's telemetry plate (`IntelligenceOverlay.tsx`).
Both open the same chat panel: the sphere button dispatches the
`cmc:open-assistant` window event (`openAssistant()` in
`src/lib/pageAssistant.ts`), which the panel listens for.

The orb sits **bottom-right, by itself** at 116px from the bottom
(clearing the Quick Links dock and ticker). The sphere's CMC AI Core
voice panel and zoom/reset rail were moved out of that corner: they
now live bottom-left as World-button-sized buttons stacked directly
above the World Explorer launch button (on the home route it is
docked in the ticker row: left 20px, bottom 64px, 52×44 — see
`home-command-phase1.css`; voice button bottom 118px, zoom rail
bottom 172px; the mic/zoom buttons fade out once the hero is
scrolled past). The collapsed voice panel is a 52×44 button showing
only a mic glyph (its "Show/Hide voice" text remains in the
accessibility tree); expanding it restores the full panel growing
upward from the same anchor.

## Who may use the AI — Pro gate (`src/lib/entitlements.ts`)

AI is a Pro feature. For now Pro means **the site owner only** (the
`ADMIN_UIDS` account); students, teachers and signed-out visitors see a
lock notice. The gate lives in three layers, all resolving through
`resolveAiEntitlement` (React) / `aiEntitled()` (static pages):

- **Nova panel** (`PageAssistant.tsx`): locked visitors get a lock card
  (no chat input); `askAssistant` also refuses `aiEntitled: false` as
  `pro-only` before any backend call or quota spend.
- **Writing/speaking coach** (`aiCoach.ts` + trend card): the same
  `pro-only` refusal in `askCoach`/`askSpeechCoach`; the card shows the
  lock notice and hides the probe/setup steps.
- **Static pages** (`public/assets/js/cmc-ai-logic.js`): every `ask*`
  entry refuses `pro-only` unless the shared session uid
  (`cmc-student-uid` in localStorage) is the owner uid — mirrored in
  `AI_OWNER_UIDS`, keep in sync with `ADMIN_UIDS`.

**When paid plans launch:** append subscriber UIDs to `PRO_AI_UIDS` in
`entitlements.ts` (and mirror them into `AI_OWNER_UIDS` in
`cmc-ai-logic.js`), or set `plan: 'pro'` on their Firestore profile —
the resolver already honours both, so unlocking paying users needs no
UI changes.

Honest limit: this gates the UI and the in-browser cores. The direct
Free.ai/Gemini keys still ship in the bundle by design of those
backends, so a determined visitor could extract a key and call the
provider directly. The hard wall is a server-side proxy (Cloud
Function holding the key and checking the caller's plan) — see the
CORS fallback note under Option B2.

## Three backends, one seam (`src/lib/pageAssistant.ts`)

### Option B — direct Gemini key (quickest switch-on)

1. Create a key at <https://aistudio.google.com/apikey>
   ("Create API key" — free tier, no billing needed).
2. **Restrict the key** (Google Cloud → APIs & Services → Credentials →
   the key): *API restrictions* = **Generative Language API** only;
   *Application restrictions* = **HTTP referrers**, add
   `https://cmckhmer.github.io/*` (and `http://localhost:5173/*` for dev).
   The key is visible in the page bundle by design of this path — the
   referrer restriction is what stops other sites spending it.
3. GitHub repo → *Settings → Secrets and variables → Actions →
   Variables* → add `VITE_GEMINI_API_KEY` with the key.
4. Re-run the **Build & Deploy to GitHub Pages** workflow (it already
   passes the variable to the build).

When the variable is set, Nova calls
`generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent`
with the key in the `x-goog-api-key` header. Model overridable via
`VITE_AI_COACH_MODEL`.

### Option B2 — Free.ai key (OpenAI-compatible, takes precedence)

1. Create a free account at <https://free.ai> and generate an
   `sk-free-…` key (Account → API). Free tier: 30K tokens/day,
   1,000 requests/month.
2. GitHub repo → *Settings → Secrets and variables → Actions →
   Variables* → add `VITE_FREE_AI_API_KEY` with the key (optional
   `VITE_FREE_AI_MODEL`, default `auto`).
3. Re-run the **Build & Deploy to GitHub Pages** workflow.

When set, Nova calls `https://api.free.ai/v1/chat/completions` with a
Bearer key and takes precedence over the Gemini key above (delete the
variable to fall back). A 402 (token pool spent) surfaces as Nova's
out-of-quota notice; a busy 503 is retried once. Note the key ships in
the page bundle like Option B — the plan caps are the spend ceiling —
and browser CORS from the site origin must hold for this path to work;
if it doesn't, use Option B or A instead.

### Option A — Firebase AI Logic (no key in the page)

The pipeline the AI writing coach already ships (`src/lib/aiCoach.ts`):
Firebase AI Logic with the **Gemini Developer API** backend, App Check
(reCAPTCHA Enterprise site key from Firestore `site_config/ai` →
`appCheckKey`), SDK lazy-imported only when a message is sent. If the
coach already answers students, Nova already works this way.

Owner steps (Firebase console, `creative-minds-cambodia`):

1. **Build → AI Logic → Get started** → **Gemini Developer API** backend
   → enable for the web app.
2. **Build → App Check → Apps** → register the web app with
   **reCAPTCHA Enterprise**, paste the site key into Firestore →
   `site_config/ai` → `appCheckKey` (no rebuild needed).

The direct key wins when both are configured. Either way, failures are
classified (`classifyAiFailure` from the coach) and the panel names the
exact missing step: project-quota 429s say so, App Check vs AI Logic vs
key problems each get their own sentence.

## Guard rails & limits

- Kid-safe system prompt: plain English (CEFR A2–B1), ~120-word answers,
  site page names, never invents scores/grades/dates, never asks for
  personal details.
- **20 questions per browser per day** (localStorage counter) — a
  courtesy cap, not abuse-proofing. App Check (Option A) or key
  restrictions + free-tier quotas (Option B) are the real gates.
- Conversations are **never persisted** by the site; the only context
  sent is the current page hash/path. Prompts are processed by Google
  under the respective API terms.
- If abuse or bills ever appear, the upgrade path is a thin proxy in
  `functions/` holding the key server-side — `askAssistant`'s generator
  seam was designed for exactly that swap.
