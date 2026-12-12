# Website performance audit and optimization report

Audit date: 2026-12-06. The baseline measurements below are from the production build before this optimization pass. Features, routes, content, animations, and 3D experiences were retained.

## Baseline findings (before changes)

| Rank | Finding | Evidence / likely user impact |
|---|---|---|
| **CRITICAL** | Initial React payload was large despite existing lazy sections. | Production build emitted `index-C5FIo_jp.js` at **905.29 kB (260.63 kB gzip)** and shared `vendor-IIAO57BT.js` at **921.92 kB (286.12 kB gzip)**. Together about **1.83 MB raw / 546.75 kB gzip**, before eagerly imported CSS (**664.22 kB / 100.86 kB gzip**). The app had many lazy sections, but large shared modules and datasets still flowed into the eager graph.
| **HIGH** | Global styling is large and render-blocking. | `src/main.tsx` imports 15 global CSS files. Baseline CSS was **664.22 kB / 100.86 kB gzip**. Two separate public stylesheets referenced by `index.html` (`assets/css/cmc-system.css` and `cmc-nexus-fonts.css`) are absent in this checkout/build and remain runtime URLs.
| **HIGH** | Homepage requests several third-party font families. | `index.html` originally requested seven families/sets from Google Fonts: Inter, JetBrains Mono, Orbitron, Plus Jakarta Sans, Space Grotesk, Syne, and Chakra Petch. Local WOFF2 assets total about **251 kB** across 12 files.
| **HIGH** | Large route-specific media and legacy assets must remain route-scoped. | Public media includes a **2.17 MB** MP4, **883 kB** WebM, and **531 kB** MP4. The largest image is **2.38 MB** (`public/assets/images/spotlight-cosmos.webp.png`, a PNG-suffixed WebP candidate). There are **66.8 MB** of MP3 files total, largely tests/listening resources. Self-contained legacy pages and a 603 kB Three.js public vendor script are outside the Vite graph.
| **MEDIUM** | Feature splitting was inconsistent. | Existing `React.lazy` sections included a **1.03 MB** `ChessScene` chunk, appropriately separate from the homepage. However, reader workbook datasets (about 378 kB rendered in the bundle), `pdfjs-dist`, Firebase transitive dependencies, and some feature UI/data were in the initial graph. Build warnings showed that a dynamic import of `studentAuth.ts` / `firebase.ts` did not defer them when other modules imported them statically.
| **MEDIUM** | Three non-module public scripts ran parser-blocking. | `index.html` included `cmc-universe-interactions.js`, `cmc-core-dialogue.js`, and `cmc-galaxy-worlds.js` without `defer`.
| **MEDIUM** | Archive translations are sizable but correctly page-scoped. | `public/data/khmer-archive-translations.json` is about **392 kB** and is fetched by the archive translation control, not the React homepage. The archive translation control remains available and reopenable; no archive content was removed.
| **LOW** | Large media variants and animation costs need route-level review. | Images total roughly 28 MB across 147 JPEGs, 16 PNGs, and 19 WebPs. Canvas effects already use visibility handling; the 3D chess scene is isolated. Broad visual/animation changes risk feature and design regressions without profiling evidence.

## Changes implemented

- Reduced the Google Fonts stylesheet request from seven families to **Plus Jakarta Sans, Syne, and Chakra Petch**, preserving the chosen site typography rather than redesigning the UI.
- Added `defer` to the three existing classic startup scripts, preserving their original order.
- Kept Command Palette and Teacher Tools out of the eagerly rendered React tree; they load when opened/needed.
- Split lightweight startup memory facts (`src/lib/coreMemoryCatalog.ts`) from graph-backed catalog generation (`src/lib/coreUniverseCatalog.ts`). Core decisions and palette/selected-route recommendations now load decision/catalog/voice dependencies on demand.
- Prevented the shared manual vendor chunk from forcing PDF.js, Firebase and its transitive regex/IndexedDB packages, and demo confetti into that always-loaded chunk. PDF parsing and route integrations remain available when their features are used.
- Added regression tests for the deferred loading boundaries and updated feedback UI tests to await the async decision context.
- Added the uploaded class-timer concept to the Teacher Tools page with the existing hero/glass visual language, responsive layout and light/dark support. It includes custom duration, presets, start/pause/resume/reset, fullscreen, a completion notice and a short optional-on-capability bell tone. Its stylesheet stays route-specific.

No educational material, routes, 3D scenes, animations, or working controls were removed. Reader workbook data is emitted separately from the homepage entry (about **379 kB raw / 96 kB gzip**), and the graph/catalog chunks are small and separately emitted. PDF.js now has its own feature chunk (**508 kB / 156 kB gzip**) and worker; these are not statically imported by the initial entry. The 3D ChessScene remains a route-specific chunk (**1,028 kB / 289 kB gzip**).

## Comparable production bundle measurements

Same Vite version and build pipeline; compare baseline and optimized production build output. Rounded figures:

| Measure | Baseline | Optimized | Change |
|---|---:|---:|---:|
| Main entry JS | 905.29 kB / 260.63 kB gzip | 400.81 kB / 124.33 kB gzip | **−504.48 kB raw / −136.30 kB gzip (about 52% of entry gzip)** |
| Shared vendor JS | 921.92 kB / 286.12 kB gzip | 247.36 kB / 78.05 kB gzip | **−674.56 kB raw / −208.07 kB gzip (about 73% of vendor gzip)** |
| Entry + shared vendor | **1,827.21 kB / 546.75 kB gzip** | **648.17 kB / 202.38 kB gzip** | **−1,179.04 kB raw / −344.37 kB gzip (about 63% less initial JS)** |
| Global CSS | 664.22 kB / 100.86 kB gzip | 654.83 kB / 99.99 kB gzip | **−9.39 kB raw / −0.87 kB gzip**; Teacher Tools timer styling is emitted separately as a **9.58 kB / 2.70 kB gzip** feature stylesheet. |

The optimized HTML statically references the entry and shared vendor only; the larger PDF, workbook, Firebase, palette, teacher-tools, and 3D feature chunks are dynamically loaded by their corresponding features. The PDF worker is emitted separately and is not fetched until PDF reading is requested. These figures are build artifact sizes, not a device-specific Lighthouse or real-user timing claim. A deterministic before/after browser network trace was not available in this audit, so no measured FCP/LCP/INP improvement is claimed.

## Verification and remaining bottlenecks

- `npm run typecheck`: passes.
- Full `npm test`: **176 test files, 1,656 tests passed**, including the new timer integration and interaction tests. Existing test-environment notices include unsupported canvas `getContext()` calls and CSS-tree iteration limits; they did not fail tests.
- Production `npm run build`: passes. It still reports two existing absent public CSS URL warnings and the Firebase modules' mixed static/dynamic import warning. It also warns about the intentionally isolated 1,028 kB ChessScene chunk; no chunk-warning threshold was suppressed.
- Full `npm run lint`: exits successfully with **154 warnings and no errors**. Warnings include effect-state, hook dependency, compiler memoization, existing `any` usage, and refresh-export notices across the existing codebase; modified `App.tsx` / `CommandPalette.tsx` also report some hook/effect warnings.
- `git diff --check`: passes.

Remaining high-value investigations: reduce the substantial global CSS safely; inspect and reconcile missing public stylesheet URLs; find why some Firebase/auth imports are still shared statically, then measure login and no-login routes in a browser; review the oversized 3D scene and largest images/videos on their owning routes. The 1.33 MB PDF worker and 508 kB parser remain large downloads when PDF reading is explicitly used, not homepage dependencies.

## Optimizations intentionally avoided

- No 3D scenes, animation loops, educational content, routes, or interactions were removed or visually simplified.
- No blanket media conversion/compression was applied without checking dimensions, rendered sizes, or quality.
- The global CSS stack was not aggressively purged because broad CSS removal risks theme/component regressions; it remains a measured follow-up.
- Firebase behavior was not rewritten to force lazy auth initialization: the current mixed import graph needs route/runtime tests before safely changing auth availability.
- Archive translation JSON was not removed, hidden permanently, or split in a way that risks losing its reopenable control/offline behavior.
