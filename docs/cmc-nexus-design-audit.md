# CMC Nexus design-system audit and implementation plan

Status: foundation in progress; this is a source inventory, not a visual certification. No page has yet been checked in both themes at all requested viewports.

## Architecture and theme

- 27 React catalog routes in `src/lib/sitePages.ts` plus home, teacher-command-center and aliases. `App.tsx` / `SectionDirectory` host routes; `Navbar`, `GlassPage`, `ThemeToggle`, `KnowledgeProfile`, `SpotlightCarousel`, `TeacherPassModal` and `StudentAuthModal` are shared UI.
- 152 public HTML documents include planners, assessments, studio, games and the embedded Sphere. These are separate applications, not all React routes. Some are generated or have self-contained CSS and cannot safely receive indiscriminate global overrides.
- `src/main.tsx` loads layered app styles (index, glass, iridescent, motion, future-learning, gold, holographic-theme, learning-surfaces, space-neon, button-depth, readable-shell, home-news-layout, nexus-typography). Several layers redefine the same colors; consolidate incrementally after visual verification.
- `public/assets/css/cmc-system.css` contains shared palette and marble tokens, but is explicitly linked by only two public HTML files. Planner and worksheet documents generally use `public/assets/js/cmc-shared.js`, `html[data-theme]` and their own inline CSS. The React app uses `html.light` and the shared `cmc-theme` storage key. Other standalone apps require individual review.
- `src/learning-surfaces.css` provides reading surfaces; `src/components/auth-glass.css` handles two authentication dialogs; `public/assets/css/cmc-galaxy.css` styles the embedded Sphere. `public/studio/index.html` and self-contained games have their own UI and theme behavior.

## Design principles

CMC Nexus is a futuristic educational command network, not a generic dashboard. Keep the Sphere visually central, destination navigation orbital, and information HUDs compact and restrained. Reading-intensive tools need clear, opaque reading surfaces where necessary. Dark and light themes share geometry, tokens and hierarchy; light mode uses deep ink and reduced glow. Use geometric display type, readable UI type and monospaced technical labels; do not track paragraphs widely. Use purpose-specific primary, secondary, utility and danger controls with clear focus and disabled states. Support keyboard, contrast, touch targets and reduced motion. Preserve functionality, real data, accessibility and existing page identity.

## Plan

1. Establish semantic dark/light tokens in the existing common token file, compatible with React `.light` and standalone `data-theme`. Preserve legacy aliases while migrating shared UI in small, tested increments.
2. Migrate shared reading surfaces, headers, dialogs and controls to tokens without flattening special-purpose page designs. Keep focus, reduced-motion and dark-backed exceptions intact.
3. Audit each standalone family and its actual entry points; integrate tokens explicitly, preserving gameplay, authentication, accessibility and content. Do not inject CSS blindly into assessments or generated files.
4. Use a real browser with signed-in and signed-out states to check every route in both themes at desktop, tablet and mobile sizes, including focus, hover, forms and dialogs. Record failures and fix by shared component or family.
5. Re-run route, asset, accessibility and full test checks; repeat the inventory and resolve outstanding legacy styling. Source inventory and passing unit tests are not substitutes for visual QA.

## React route inventory

- `#announcements` — Announcements — visual/theme/responsive QA pending
- `#news` — Cambodia education news — visual/theme/responsive QA pending
- `#toefl-ibt-mock` — TOEFL iBT full mock test — visual/theme/responsive QA pending
- `#toefl-mini-test` — TOEFL mini mock — visual/theme/responsive QA pending
- `#toefl-junior-assessments` — TOEFL Junior assessments — visual/theme/responsive QA pending
- `#toefl-itp-planner` — TOEFL ITP planner — visual/theme/responsive QA pending
- `#daily-assessment` — Daily assessment records — visual/theme/responsive QA pending
- `#kid-grades` — Kid 5–12 pathway — visual/theme/responsive QA pending
- `#gep-isec` — GEP & ISEC — visual/theme/responsive QA pending
- `#resources` — Resource library — visual/theme/responsive QA pending
- `#library` — Reading room — visual/theme/responsive QA pending
- `#games` — Learning games — visual/theme/responsive QA pending
- `#brain-lounge` — The Brain Lounge — visual/theme/responsive QA pending
- `#teacher-tools` — Teacher tools — visual/theme/responsive QA pending
- `#lms-workspace` — Creative Minds Studio — visual/theme/responsive QA pending
- `#live-results` — Live class results — visual/theme/responsive QA pending
- `#interactive-demo` — Try it live — visual/theme/responsive QA pending
- `#features` — Features — visual/theme/responsive QA pending
- `#toolkit` — A look inside — visual/theme/responsive QA pending
- `#whats-live` — What is live — visual/theme/responsive QA pending
- `#practice-notes` — Useful practice — visual/theme/responsive QA pending
- `#roi-calc` — Time calculator — visual/theme/responsive QA pending
- `#pricing` — Pricing — visual/theme/responsive QA pending
- `#faq` — Questions & answers — visual/theme/responsive QA pending
- `#get-started` — Get a teacher account — visual/theme/responsive QA pending
- `#event-horizon` — The Event Horizon — visual/theme/responsive QA pending
- `#users-admin` — Users & teachers — visual/theme/responsive QA pending

## Standalone document inventory

Each entry requires dark/light, navigation, typography, surfaces, controls, forms, focus/hover and responsive review where applicable. “Shared JS” indicates source reference, not confirmed runtime behavior.

- `public/arcade/galica/index.html` — shared JS; QA pending
- `public/arcade/word-creator/index.html` — shared JS; QA pending
- `public/biweek-planner/index.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w4-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w5-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w7-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9a-w8-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w2-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/9b-w8-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/_template.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/business-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/diagnostic.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/inference-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w2-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w2-matching.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w3-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w3-paraphrase.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w4-inference.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w5-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w6-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w6-tone.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w7-bionics.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w8-ai.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/isec2-w8-recap.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/prediction-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w4-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w5-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w7-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9a-w8-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w2-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/9b-w8-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/business-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/diagnostic.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/inference-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w2-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w2-matching.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w3-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w3-paraphrase.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w4-inference.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w5-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w6-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w6-tone.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w7-bionics.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w8-ai.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/isec2-w8-recap.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/prediction-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/short-conversations.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/structure.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week2-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week8-mock.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week8-recap-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week8-recap-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/private/week8-recap-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/rhetorical.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/short-conversations.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/structure.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week2-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week3-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week4-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week5-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week6-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week7-reading.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week8-mock.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week8-recap-grammar.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week8-recap-listening.html` — shared JS, data-theme; QA pending
- `public/biweek-planner/tests/week8-recap-reading.html` — shared JS, data-theme; QA pending
- `public/copyright-notice.html` — independent/other; QA pending
- `public/cryo-lockdown.html` — shared JS, data-theme; QA pending
- `public/dev-pick-ghost-mountain.html` — independent/other; QA pending
- `public/gep/world-class-1/index.html` — data-theme; QA pending
- `public/gep/world-class-1/main.html` — data-theme; QA pending
- `public/gep/world-class-1/unit.html` — data-theme; QA pending
- `public/gep/world-class-1/unit10.html` — data-theme; QA pending
- `public/gep/world-class-1/unit11.html` — data-theme; QA pending
- `public/gep/world-class-1/unit12.html` — data-theme; QA pending
- `public/gep/world-class-1/unit2.html` — data-theme; QA pending
- `public/gep/world-class-1/unit3.html` — data-theme; QA pending
- `public/gep/world-class-1/unit4.html` — data-theme; QA pending
- `public/gep/world-class-1/unit5.html` — data-theme; QA pending
- `public/gep/world-class-1/unit6.html` — data-theme; QA pending
- `public/gep/world-class-1/unit7.html` — data-theme; QA pending
- `public/gep/world-class-1/unit8.html` — data-theme; QA pending
- `public/gep/world-class-1/unit9.html` — data-theme; QA pending
- `public/hologram-navigation.html` — shared tokens; QA pending
- `public/library/the-hollow-below.html` — independent/other; QA pending
- `public/mafia.html` — shared JS; QA pending
- `public/reason-lab.html` — shared JS, data-theme; QA pending
- `public/rfc-change3/dictation.html` — independent/other; QA pending
- `public/rfc-change3/review-tests.html` — independent/other; QA pending
- `public/rfc-change3/unscramble.html` — independent/other; QA pending
- `public/rfc-change3/word-list.html` — independent/other; QA pending
- `public/rfc1/dictation.html` — shared JS; QA pending
- `public/rfc1/unit-test.html` — independent/other; QA pending
- `public/rfc1/unscramble.html` — independent/other; QA pending
- `public/rfc1/word-list.html` — independent/other; QA pending
- `public/rfc2/rfc2dic.html` — shared JS; QA pending
- `public/rfc2/rfc2un.html` — shared JS; QA pending
- `public/rfc2/rfc2unittest.html` — shared JS; QA pending
- `public/rfc2/rfc2unitwords.html` — shared JS; QA pending
- `public/rfc3/dictation.html` — shared JS; QA pending
- `public/rfc3/doctor-fish.html` — shared JS; QA pending
- `public/rfc3/review-tests.html` — shared JS; QA pending
- `public/rfc3/unit12-13-quiz.html` — data-theme; QA pending
- `public/rfc3/unit13hw.html` — shared JS; QA pending
- `public/rfc3/unit15-quiz.html` — data-theme; QA pending
- `public/rfc3/unit15hw.html` — shared JS; QA pending
- `public/rfc3/unit16-quiz.html` — data-theme; QA pending
- `public/rfc3/unit16hw.html` — shared JS; QA pending
- `public/rfc3/unit2hw.html` — shared JS; QA pending
- `public/rfc3/unit3hw.html` — shared JS; QA pending
- `public/rfc3/unit4hw.html` — shared JS; QA pending
- `public/rfc3/unscramble.html` — shared JS; QA pending
- `public/rfc3/word-list.html` — shared JS; QA pending
- `public/studio/index.html` — shared JS; QA pending
- `public/syntax-clash-pro.html` — shared JS, data-theme; QA pending
- `public/teacher-command-center.html` — shared tokens, data-theme; QA pending
- `public/toefl-ibt/TEMPLATE.html` — independent/other; QA pending
- `public/toefl-ibt/index.html` — shared JS, data-theme; QA pending
- `public/toefl-ibt/toefllistening-MIGRATED.html` — data-theme; QA pending
- `public/toefl-ibt/toeflreading-MIGRATED.html` — data-theme; QA pending
- `public/toefl-ibt/toeflspeaking-MIGRATED.html` — data-theme; QA pending
- `public/toefl-ibt/toeflwriting-MIGRATED.html` — data-theme; QA pending
- `public/voice-quest.html` — shared JS, data-theme; QA pending
- `public/word-forge.html` — shared JS; QA pending
- `public/writequest.html` — shared JS; QA pending
