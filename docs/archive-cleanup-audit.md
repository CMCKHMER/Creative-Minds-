# Archive Cleanup Audit

**Phase:** 3 — Duplicate, Orphan & Archive Cleanup Audit  
**Scope:** evidence and cleanup planning only; `docs/archive-content-inventory.md` and `docs/archive-classification.md` remain the working references. No production resource or metadata was changed.

## 1. Executive Summary

- **Confirmed exact duplicates:** none established among the 29 current Archive entries, 17 books, or the two game registries. IDs/titles/files are unique in their respective registries; all `relatedContent` IDs resolve.
- **Possible duplicate:** three Early Kingdoms discovery records (`period-early-kingdoms`, `period-funan`, `period-chenla`) point to the same `khmer-time-archive.html#early` chamber. Their search labels describe distinct facets, but the target does not deep-link to distinct Funan/Chenla views. Treat as a redundant-target/record-design decision, not a deletion finding.
- **Blog pair:** the November 16 and December 22 “The Broken Promises Dark Gothic Version” Blogger posts have distinct post IDs and URLs but the same YouTube video ID/thumbnail. This establishes a shared-media repost/adaptation relationship, not whether the posts’ body/context should both remain. Keep both pending human review.
- **Orphans:** no confirmed Archive orphan. All 29 catalog records have a route or intentional SPA target; all catalog relationship IDs resolve. The per-post blog feed is dormant in the app UI, but is not an Archive candidate by default.
- **Local integrity:** no broken Archive route, relevant game destination, book PDF/cover, or checked local Archive-page asset was found. External destinations were not fetched; see §6.
- **Access review:** the Archive catalog excludes private-test and teacher-only routes, and existing tests assert that exclusion. Separately, source inspection found important **potential static-content exposure paths** for teacher-book markup, private test questions, and the member mini-mock bank. These are not Archive links; do not index them before the owners/security reviewer resolve their access expectations.
- **Recommendation:** move only high-confidence metadata/reference corrections into a later approved phase. Resolve the security/access and human-review items first. No cleanup has been implemented.

## 2. Exact Duplicate Audit

| Compared resources | Evidence compared | Finding |
|---|---|---|
| 29 Archive catalog records | IDs, titles, categories/types, routes, relationships and source pages | No identical IDs or titles. No exact duplicate confirmed. One repeated destination group is recorded in §3. |
| 17 library books | IDs, titles, PDF paths, workbook associations, shelves and levels | No duplicate ID, title or PDF path. A book plus its linked interactive workbook is a paired format, not a duplicate catalog book. |
| 13 `LEARNING_GAMES` vs 6 `BRAIN_GAMES` | IDs, titles, skill/genre, launch route/mode and source registry | No duplicate IDs, exact titles or destinations across registries. Similar “Word Forge” / “Word Creator” names are distinct games and routes. Do not merge registries. |
| Blog pair | Distinct Blogger IDs/URLs/dates; title, media field and YouTube video ID | Same media is reused; the relationship is a probable repost/media edition, not a confirmed exact duplicate of the complete post content. See §4. |
| Bi-weekly test variants | Public/private paths, page payload, scoring/gates | Not treated as exact duplicates: private paths use assignment/teacher-scoring flow. Phase 1 inventory lists 47 private copies and 49 visible test paths; direct comparison of all pairs was not justified as cleanup because access/scoring differs. |

No file is classified for deletion in this audit.

## 3. Possible Duplicates

| Candidate | Exact evidence | Classification / safe next step |
|---|---|---|
| `period-early-kingdoms`, `period-funan`, `period-chenla` | Three unique IDs/titles, but all `href` values are `./khmer-time-archive.html#early`. The destination opens the same JS-controlled Early Kingdoms chamber; the underlying chamber has separate Funan and Chenla content/stages. | **POSSIBLE DUPLICATE / alternate discovery labels.** Decide later whether to keep three search cards, give them unique in-page deep links, or keep one chamber record with Funan/Chenla tags. Do not delete now. |
| Two “The Broken Promises…” blog entries | Same external YouTube ID `R21iV0FBoX8`, distinct Blogger post IDs and month-specific URLs. Full bodies are absent from the local feed. | **MEDIA EDITION / POSSIBLE DUPLICATE; REQUIRES HUMAN REVIEW** for canonical-post choice. |
| Public/private bi-weekly test pairs | Same/similar test names; private copies contain the assigned student runtime/teacher scoring path and account/assignment checks. | **RELATED ACCESS VERSIONS**, not duplicate public content. Never merge paths or surface private copies in the public Archive. |
| Cambodian Heritage Archive Hub vs Khmer Time Archive | Hub route `public/subjects/cambodia-history.html` offers overview, era rail and Explorer; timeline route is a separate five-chamber, interactive chronology. | **RELATED CONTENT / alternate entry points**, not duplicates. |
| Origins article, Data Lab and Origins timeline chamber | Distinct route/purpose: overview, archaeological atlas/research, and timeline chamber. | **RELATED CONTENT**, not duplicates. |

## 4. Blog Post Review

Source: `public/blog/posts.json`; the sync implementation is `scripts/blog_sync.py`. The feed keeps Blogger post ID, title, URL, publication date, snippet, thumbnail, media type and tags, but does not retain the source post body or full embed HTML.

| Date | Blogger ID suffix | Route | Media reference |
|---|---|---|---|
| Nov 16, 2025 | `4887429594774597193` | `https://creativemindscambodia.blogspot.com/2025/11/the-broken-promises-dark-gothic-version.html` | Video; thumbnail identifies YouTube `R21iV0FBoX8` |
| Dec 22, 2025 | `4315835281770312947` | `https://creativemindscambodia.blogspot.com/2025/12/the-broken-promises-dark-gothic-version.html` | Video; same YouTube `R21iV0FBoX8` |

Both entries have the same title, `media=video`, same thumbnail/video ID and empty local snippets; each has a distinct Blogger post ID and post URL. This directly supports **same-video repost / media-edition relationship**. It does **not** show whether one post has unique surrounding text, credit, context, or was intended to supersede the other. Repository search found no internal links to either individual post; `src/components/BlogSection.tsx` links to the Blogger home page and explicitly does not render the feed. External pages were not fetched in this environment, so source-context/content comparison remains open.

**Disposition:** do not merge, delete or rename. Human owner should compare the two Blogger bodies, publication intent and canonical URL; retain both if either provides distinct context or an intentionally separate edition.

## 5. Orphaned Content

| Resource family | Orphan state | Evidence / disposition |
|---|---|---|
| 29 current Archive records | **NOT ORPHANED** | All occur in `public/data/archive-catalog.json`, rendered by `public/subjects/archive-explorer.js`; all have categories/subcategories and all relationship IDs point to existing records. Local route/hash checks are in §6. |
| 19 Archive-ready subject routes | **NOT ORPHANED** | The 19 non-placeholder subject HTML pages are represented in the catalog; timeline, map and hub pages also cross-link. `public/subjects/math.html` is the documented placeholder, not an Archive orphan. |
| 17 library books | **NOT ORPHANED** | Every entry is in `public/library/catalog.json`, has a local PDF, and is surfaced through `src/components/LibraryPage.tsx`. Existing workbook associations remain separate paired experiences. |
| Learning-game registry (13 entries) | **NOT ORPHANED** | Registered and rendered through `src/components/LearningGamesPage.tsx`; local launch paths/covers checked. `listening-scout` is an in-app entry, not a missing standalone route. |
| Brain Lounge registry (6 entries) | **NOT ORPHANED** | `src/components/BrainLoungePage.tsx` renders all six; React games are in-app, three live standalone destinations and their covers resolve. `bay-06` is intentionally coming soon. |
| `public/blog/posts.json` individual posts | **SEARCH/DISCOVERY ORPHAN outside the Archive; UI intentionally dormant** | Feed has eight external post entries, but `BlogSection.tsx` links only to the Blogger landing page. These are personal blog/media posts, not Archive candidates by default. Confirm whether dormant feed data should remain a feed source before any future cleanup. |
| Private tests and teacher-only GEP/planner pages | **NOT ORPHANED / INTENTIONALLY GATED** | Their missing public discovery paths are intentional. Do not call them orphaned or repair them by adding public links. |
| Listening/media files | **RELATIONSHIP REVIEW, not confirmed orphan** | The listening manifest maps seven tracks; other media lack consistent parent, rights and caption metadata per Phase 1. Filename-only media should remain supporting assets. |

## 6. Broken Routes & References

| Scope | Result | Classification |
|---|---|---|
| All 29 Archive `href` values | No missing local file target. Static subject targets exist; `../#games`, `../#brain-lounge`, `../#library` resolve to app-root SPA anchors. | **valid** for static targets; **dynamic-runtime-target** for SPA anchors |
| Timeline route/hash links | `khmer-time-archive.html` handles `#origins`, `#early`, `#angkor`, `#middle`, `#modern` through its JS chamber switch. Hashes are app-managed, not required to be plain HTML IDs. | **dynamic-runtime-target**, valid |
| Archive-page media/asset references | Targeted parse of the 19 cataloged subject pages checked 158 local `src`/stylesheet/media references; zero missing local files. | **valid** |
| Library paths | All 17 PDF paths exist; every declared cover path exists. No duplicate file target. | **valid** |
| Game paths and art | All local registry launch paths and declared local covers exist. Existing route tests also pass. | **valid** |
| External blog, YouTube thumbnails, Tense Master URL and other third-party destinations | No outbound fetch was performed; the sandbox network allowlist does not permit those destinations. Local feed contains distinct Blogger URLs; identical thumbnail/video ID is intentional shared media. | **ACCESS REVIEW REQUIRED / external-unverified**; no broken external URL confirmed |
| Spatial/map references | Map and timeline links use JS-managed era/site actions; Phase 1 subject-link scan found 191 local hrefs across 20 subject pages with no missing local targets. | **dynamic-runtime-target** or **valid**; no confirmed missing target |

No confirmed `broken-route`, `missing-target`, or `invalid-media-reference` was found in this focused pass. External network availability and interactive browser behavior were not independently tested here.

## 7. Archive Record Consistency

Automated structural comparison of all 29 records found: 29 unique IDs, 29 nonempty titles/routes/categories/content types, no duplicate titles, no dangling `relatedContent` IDs, and no missing static route. All 29 lack an explicit access field. Three records share the exact Early Kingdoms target. Current record-by-record route review:

| ID | Route | Result / note |
|---|---|---|
| `khmer-time-archive` | `./khmer-time-archive.html` | static route exists |
| `origins-deep-time` | `./origins-deep-time.html` | static route exists |
| `origins-data-lab` | `./origins-data-lab.html` | static route exists |
| `before-angkor` | `./before-angkor.html` | static route exists |
| `angkor-wat` | `./angkor-wat-3d.html` | static route exists |
| `sambor-prei-kuk` | `./sambor-prei-kuk.html` | static route exists |
| `preah-vihear` | `./preah-vihear-3d.html` | static route exists |
| `oudong-lab` | `./oudong-royal-lab.html` | static route exists |
| `wat-phnom` | `./wat-phnom-3d.html` | static route exists |
| `royal-palace` | `./royal-palace-3d.html` | static route exists |
| `national-museum` | `./national-museum-3d.html` | static route exists |
| `independence-monument` | `./independence-monument-3d.html` | static route exists |
| `memory-archive` | `./memory-archive-1975-1979.html` | static route exists |
| `phnom-penh-map` | `./phnom-penh-3d.html` | static route exists |
| `cambodia-map` | `./cambodia-map-3d.html` | static route exists |
| `cambodia-flag` | `./cambodia-flag-3d.html` | static route exists |
| `science` | `./science.html` | static route exists |
| `solar-system` | `./solar-system-observatory.html` | static route exists |
| `learning-games` | `../#games` | valid SPA runtime destination |
| `brain-lounge` | `../#brain-lounge` | valid SPA runtime destination |
| `reading-room` | `../#library` | valid SPA runtime destination |
| `khmer-history-hub` | `./cambodia-history.html` | static route exists |
| `period-origins` | `./khmer-time-archive.html#origins` | valid JS timeline target |
| `period-early-kingdoms` | `./khmer-time-archive.html#early` | valid JS timeline target; shared `#early` target |
| `period-funan` | `./khmer-time-archive.html#early` | valid JS timeline target; shared `#early` target |
| `period-chenla` | `./khmer-time-archive.html#early` | valid JS timeline target; shared `#early` target |
| `period-angkor` | `./khmer-time-archive.html#angkor` | valid JS timeline target |
| `period-middle` | `./khmer-time-archive.html#middle` | valid JS timeline target |
| `period-modern` | `./khmer-time-archive.html#modern` | valid JS timeline target |

Additional issues:

- **Access field absent on all 29 records.** Before a future public discovery feature, add the Phase 2 `accessLevel` and, where relevant, mechanisms. Do not infer public status from the catalog description or `public/` path; use the Phase 2 verified-route list and mark the rest `access-review-required`.
- **Repeated route:** `period-early-kingdoms`, `period-funan`, `period-chenla` all resolve to `./khmer-time-archive.html#early`; see §3. IDs and descriptive text are distinct, but there is no distinct destination state for Funan vs Chenla.
- **Hub title conflict:** record `khmer-history-hub` is “Cambodian Heritage Archive Hub,” while its route’s document title and visible h1 say “Khmer Time Archive.” Phase 1 documents that it is the hub. Keep the route and function; ask the content owner to choose a canonical display title before metadata correction.
- Category/type values are populated but not aligned to the proposed controlled vocabulary; full mappings are in §13. No route or relationship is stale in the local registry graph.
- `national-museum` has a document title but no h1 (known in Phase 1); `cambodia-flag` has a branded/generic h1. These are page semantics/accessibility follow-ups, not duplicate or route defects.

## 8. Library Consistency

- All **17** IDs, titles and PDF paths are unique; every local PDF and every declared cover exists. No duplicate catalog book is established.
- All 11 Kid 1–11 readers, two phonics books, one graded reader, two Parents & teachers books and one fiction title are present, with distinct shelves/levels. Existing tests cover real PDFs, covers and workbook integration.
- `30-student-activation-tactics` has a blank author; its rights field itself says original source/licence is to be confirmed. **Human review:** source, attribution/licence, and intended reader/access before broad discovery.
- `how-to-talk-so-kids-will-listen` is a parent/educator reference. Confirm publication/hosting permission and whether it should be discoverable by students; do not treat the shelf name alone as a technical access gate.
- Book/workbook pairs are deliberate paired formats. `alice-in-wonderland` has no workbook and is not missing one by definition. No unnecessary per-book Archive copies were found; the Archive has one Reading Room entry and the canonical list remains the library catalog.
- Static PDFs live under `public/library/books/` and the Reading Room opens books without a sign-in check. This may be intended public reading, but rights/reader policy for the two educator references is **ACCESS REVIEW REQUIRED**; do not infer that `canDownloadCopy()` controls this component.

### Record-by-record file/reference check

| ID | Title | Shelf / level | PDF path / workbook | Audit result |
|---|---|---|---|---|
| `kid-1-the-brave-tin-soldier` | The Brave Tin Soldier | Kids readers / Kid 1 | `public/library/books/kid-1-the-brave-tin-soldier.pdf`; workbook `kid-1-the-brave-tin-soldier` | PDF exists; no duplicate ID/title/file |
| `kid-2-hansel-and-gretel` | Hansel and Gretel | Kids readers / Kid 2 | `public/library/books/kid-2-hansel-and-gretel.pdf`; workbook `kid-2-hansel-and-gretel` | PDF exists; no duplicate ID/title/file |
| `kid-3-jack-and-the-magic-beans` | Jack and the Magic Beans | Kids readers / Kid 3 | `public/library/books/kid-3-jack-and-the-magic-beans.pdf`; workbook `kid-3-jack-and-the-magic-beans` | PDF exists; no duplicate ID/title/file |
| `kid-4-the-trojan-horse` | The Trojan Horse | Kids readers / Kid 4 | `public/library/books/kid-4-the-trojan-horse.pdf`; workbook `kid-4-the-trojan-horse` | PDF exists; no duplicate ID/title/file |
| `kid-5-daedalus-and-icarus` | Daedalus and Icarus | Kids readers / Kid 5 | `public/library/books/kid-5-daedalus-and-icarus.pdf`; workbook `kid-5-daedalus-and-icarus` | PDF exists; no duplicate ID/title/file |
| `kid-6-heidi` | Heidi | Kids readers / Kid 6 | `public/library/books/kid-6-heidi.pdf`; workbook `kid-6-heidi` | PDF exists; no duplicate ID/title/file |
| `kid-7-gullivers-travels` | Gulliver's Travels | Kids readers / Kid 7 | `public/library/books/kid-7-gullivers-travels.pdf`; workbook `kid-7-gullivers-travels` | PDF exists; no duplicate ID/title/file |
| `kid-8-beauty-and-the-beast` | Beauty and the Beast | Kids readers / Kid 8 | `public/library/books/kid-8-beauty-and-the-beast.pdf`; workbook `kid-8-beauty-and-the-beast` | PDF exists; no duplicate ID/title/file |
| `kid-9-the-gift-of-the-magi` | The Gift of the Magi | Kids readers / Kid 9 | `public/library/books/kid-9-the-gift-of-the-magi.pdf`; workbook `kid-9-the-gift-of-the-magi` | PDF exists; no duplicate ID/title/file |
| `kid-10-the-last-lesson` | The Last Lesson | Kids readers / Kid 10 | `public/library/books/kid-10-the-last-lesson.pdf`; workbook `kid-10-the-last-lesson` | PDF exists; no duplicate ID/title/file |
| `kid-11-the-count-of-monte-cristo` | The Count of Monte Cristo | Kids readers / Kid 11 | `public/library/books/kid-11-the-count-of-monte-cristo.pdf`; workbook `kid-11-the-count-of-monte-cristo` | PDF exists; no duplicate ID/title/file |
| `fill-in-the-blank-stories-phonics` | Fill-in-the-Blank Stories: Phonics | Phonics readers / Grades K–2 | `public/library/books/fill-in-the-blank-stories-phonics.pdf`; workbook `fill-in-the-blank-stories-phonics` | PDF exists; no duplicate ID/title/file |
| `fill-in-the-blank-stories-word-families` | Fill-in-the-Blank Stories: Word Families | Phonics readers / Grades K–2 | `public/library/books/fill-in-the-blank-stories-word-families.pdf`; workbook `fill-in-the-blank-stories-word-families` | PDF exists; no duplicate ID/title/file |
| `tales-from-the-arabian-nights` | Tales from the Arabian Nights | Graded readers / Level 1 · Grade 1 | `public/library/books/tales-from-the-arabian-nights.pdf`; workbook `tales-from-the-arabian-nights` | PDF exists; no duplicate ID/title/file |
| `how-to-talk-so-kids-will-listen` | How to Talk So Kids Will Listen & Listen So Kids Will Talk | Parents & teachers / Parents & teachers | `public/library/books/how-to-talk-so-kids-will-listen.pdf`; workbook `how-to-talk-so-kids-will-listen` | PDF exists; no duplicate ID/title/file; parent/educator rights/audience review |
| `30-student-activation-tactics` | 30 Student Activation Tactics You Need to Know | Parents & teachers / Parents & teachers | `public/library/books/30-student-activation-tactics.pdf`; workbook `30-student-activation-tactics` | PDF exists; no duplicate ID/title/file; author blank, source/licence review |
| `alice-in-wonderland` | Alice's Adventures in Wonderland | Fiction / Upper intermediate | `public/library/books/alice-in-wonderland.pdf`; workbook `none` | PDF exists; no duplicate ID/title/file; no workbook declared (not an error) |

## 9. Game Registry Consistency

| Registry | Count | Consistency finding |
|---|---:|---|
| `src/data/learningGames.ts` | 13 | IDs unique; local routes and covers resolve; external Tense Master destination not checked. `Listening Scout` is a valid in-app game with no `externalUrl`. |
| `src/games/registry.ts` | 6 (5 live, 1 coming soon) | IDs unique; three local standalone routes and covers resolve; two React cartridges launch in-lounge; `bay-06` is intentionally reserved. |
| Cross-registry comparison | 19 total | No duplicate IDs, exact titles or shared launch routes. “Word Forge” (English-prefix/suffix learning game) vs “Word Creator” (arcade word game) are separate registrations. Keep the registries separate. |

### Curriculum learning-game records — `LEARNING_GAMES`

| ID | Registry title | Skill / level | Destination | Art/reference | Audit result |
|---|---|---|---|---|---|
| `reason-lab` | Reason Lab · Critical Thinking Trainer | Reading / Grades 5–12 | `public/reason-lab.html` | `public/images/games/reason-lab.jpg` | unique ID; destination is present in the registry |
| `cryo-lockdown` | Cryo-Vault Lockdown · DNA Bank Escape | Reading / Grades 5–10 | `public/cryo-lockdown.html` | `public/images/games/cryo-lockdown.jpg` | unique ID; destination is present in the registry |
| `voice-quest` | Talk to me · Speak to Play | Speaking / Grades 1–9 | `public/voice-quest.html` | `public/images/games/voice-quest.jpg` | unique ID; destination is present in the registry |
| `word-forge` | Word Forge · Prefix & Suffix Workshop | Vocabulary / Grades 4–9 | `public/word-forge.html` | `public/images/games/word-forge.jpg` | unique ID; destination is present in the registry |
| `writequest` | WriteQuest · Guided Writing Studio | Vocabulary / Grades 5–9 | `public/writequest.html` | `public/images/games/writequest-bg.jpg` | unique ID/route; title conflicts with page branding |
| `syntax-clash-pro` | Syntax Clash Pro · Grammar Hacker | Grammar / Grades 5–12 | `public/syntax-clash-pro.html` | `public/images/games/syntax-clash-bg.jpg` | unique ID; destination is present in the registry |
| `tense-master` | Tense Master · 12 English Tenses | Grammar / Grades 5–12 | `https://cmckhmer.github.io/TenseMaster/` (external; unverified) | — | unique ID; external target unverified |
| `affix-architect` | Affix Architect | Vocabulary / Grades 4-7 | in-app (no standalone URL) | `public/images/games/affix-architect.jpg` | unique ID; destination is present in the registry |
| `context-clue-sleuth` | Context Clue Sleuth | Vocabulary / Grades 5-8 | in-app (no standalone URL) | `public/images/games/context-clue-sleuth.jpg` | unique ID; destination is present in the registry |
| `main-idea-mission` | Main Idea Mission | Reading / Grades 6-9 | in-app (no standalone URL) | `public/images/games/main-idea-mission.jpg` | unique ID; destination is present in the registry |
| `verb-relay` | Verb Relay | Grammar / Grades 4-8 | in-app (no standalone URL) | `public/images/games/verb-relay.jpg` | unique ID; destination is present in the registry |
| `sound-match` | Sound Match Studio | Early literacy / Pre-K to Grade 2 | in-app (no standalone URL) | `public/images/games/sound-match.jpg` | unique ID; destination is present in the registry |
| `listening-scout` | Listening Scout | Listening / Grades 5-9 | in-app (no standalone URL) | `public/images/games/listening-scout.jpg` | unique ID; in-app route, no standalone URL required |

### Brain Lounge records — `BRAIN_GAMES`

| ID | Title | Genre / status | Mode / destination | Art/reference | Audit result |
|---|---|---|---|---|---|
| `brickforge` | BrickForge | Reflex / live | react · in-lounge React cartridge | `public/arcade/art/cover-brickforge.jpg` | unique ID; registry status and destination consistent |
| `chess3d` | Arena Chess 3D | Strategy / live | react · in-lounge React cartridge | `public/arcade/art/cover-chess3d.jpg` | unique ID; registry status and destination consistent |
| `galica` | Galica | Shooter / live | standalone · `public/arcade/galica/index.html` | `public/arcade/art/cover-galica.jpg` | unique ID; registry status and destination consistent |
| `mafia` | Mafia Noir | Deduction / live | standalone · `public/mafia.html` | `public/arcade/art/cover-mafia.jpg` | unique ID; registry status and destination consistent |
| `word-creator` | Word Creator | Word / live | standalone · `public/arcade/word-creator/index.html` | `public/arcade/art/cover-word-creator.jpg` | unique ID; registry status and destination consistent |
| `bay-06` | Cartridge Bay 06 | In the workshop / coming-soon | reserved · reserved placeholder | — | unique ID; registry status and destination consistent |

**Title inconsistency for later decision:** registry `WriteQuest · Guided Writing Studio` (`id=writequest`, route `public/writequest.html`) vs page `<title>`/visible logo `WriteCraft — Guided Writing Studio`; the same page’s gate/instructions/score slug still say WriteQuest. Preserve route and ID; owner should choose canonical product name before normalizing the card/page copy. Minor card/page wording differences also exist for `voice-quest` (“Talk to me · Speak to Play” vs “Talk to me — Speak English to Play”) and `word-forge` (“Word Forge…” vs “The Word Forge…Glossy 3D Edition”); these are title consistency, not duplicates.

## 10. Access Boundary Audit

### Public Archive discovery

- `src/tests/archiveExplorer.test.ts` explicitly asserts that the Archive catalog contains no `teacher-command-center.html`, `/private/`, `answer-seals`, or `teacher-key` references. The catalog surface contains subject records and SPA collection links; none points directly to a teacher-only/private test route. Access metadata is still absent on all 29 records, so Phase 2’s route-specific `access-review-required` states must be carried forward.
- `relatedContent` edges reference only the same 29 catalog IDs; no public relation points to private tests, teacher keys, or admin pages. The History/map/timeline links are to public subject pages or JS-controlled experiences.
- Game collection cards preserve the two existing access models: learning-game rounds are account-gated with three explicitly capped guest samples; Brain Lounge permits a one-level BrickForge guest sample. All nine checked local standalone game routes call `CMC_GATE.guard('account', …)`; the React cartridge UI also checks account/sample state. Tense Master is external and **ACCESS REVIEW REQUIRED**.

### Potential static-content exposure paths (not Archive links; do not index)

| Resource/source | Evidence | Risk classification / action |
|---|---|---|
| World Class 1 teacher edition: `public/gep/world-class-1/index.html`, `main.html`, `unit.html`, `unit2.html`…`unit12.html` (14 pages) | All load `teacher-gate.js`, which hides body content via client-side CSS for non-teachers. Unit pages include inline answer-key toggles and answer-bearing content in HTML source. | **ACCESS REVIEW REQUIRED — potential direct-static-source exposure.** The client-side gate is not a server-side route authorization in this repository. Keep out of Archive/search; owner/security review should decide whether deployment requires server-side protection. |
| Bi-weekly private tests: `public/biweek-planner/tests/private/*.html` (47 copies) | Sample `9a-w2-orientation.html` embeds `window.CMC_PRIVATE_TEST` prompts/options in the public static HTML before the runtime checks login, assignment ID/class/window. It has `noindex,nofollow`, which is not access control. Existing hardening plan says answers are absent from private pages and stored separately. | **ACCESS REVIEW REQUIRED — question-content exposure path** if raw static source is considered private. Assignment/auth gates protect test use/submission; the checked payload does not contain the answer key. Do not place these routes in public discovery. |
| Member mini-mock bank: `public/data/mini-mock-bank.json` | Contains 8 practice questions with `correctIndex` and `explanation`. `src/lib/memberMock.ts` tries the member-only Edge Function but deliberately falls back to this public static bank. `docs/server-side-hardening-plan.md` documents answers reaching the browser on both paths. | **ACCESS REVIEW REQUIRED — known member/answer exposure** if this practice bank is intended to remain member-only or answers should stay hidden until completion. This is not a teacher answer key and is not in the Archive catalog; Phase 2’s `restricted` label is too broad for the practice resource. Keep separate from encrypted answer seals. |
| Bi-weekly teacher answer seals | `public/biweek-planner/answer-seals.json` stores `epk`/`iv`/`ct` ciphertext; `answer-seal.js` retrieves the private key from Firestore `teacher_secrets/answer-seal` under verified-teacher rules. | No plaintext answer-key exposure confirmed in the inspected files. Preserve as restricted and out of public Archive content. |
| Library PDFs and educator references | PDFs are under `public/library/books/`; `LibraryPage` is publicly readable and does not call `canDownloadCopy`. The two Parents & teachers entries have rights/audience questions. | Likely intentional public Reading Room for permitted titles; **ACCESS/RIGHTS REVIEW REQUIRED** for educator references and any account-only expectation. No change recommended until policy/rights are confirmed. |

**No Archive-to-private leak was found.** The risks above are direct static paths from a separate resource system, not links added by the public Archive. Repository-source review does not prove the current live host’s HTTP configuration; no live HTTP probe was made.

## 11. History Overlap Review

| Experience | Distinct purpose/content | Decision |
|---|---|---|
| `public/subjects/cambodia-history.html` — hub | Introductory discovery, curated links, era rail and Archive Explorer. | **KEEP**; connect to timeline and standalone topic records. |
| `public/subjects/khmer-time-archive.html` — five-era timeline | Interactive Origins, Early Kingdoms, Angkor, Middle Period and Modern chambers, evidence/debate, maps and stage-level content. | **KEEP**; not a duplicate of the hub. |
| `origins-deep-time.html`, `origins-data-lab.html`, Origins chamber/hash | Editorial overview, archaeological atlas/research visualization, and timeline view are different experiences. | **KEEP + CONNECT**; no consolidation. |
| `memory-archive-1975-1979.html` | Focused, source-led bilingual remembrance resource vs broad Modern Cambodia overview. | **KEEP + CONNECT**; preserve sensitivity notes and independent path. |
| Landmark/history pages | Each is a separate site/place exhibit with its own 3D or interpretive experience; timeline/hub/map links are connectors. | **KEEP + CONNECT**; no page is a confirmed duplicate. |

Removing any of these would remove a distinct overview, interaction, research view or source-led topic path. Existing history overlap conclusion remains supported.

## 12. Landmark Entry Points

Keep the following as separate landmark records/routes and retain repeated, purposeful links:

| Landmark | Standalone route | Alternate discovery paths (existing relationships/navigation) |
|---|---|---|
| Angkor Wat — 3D Heritage Reconstruction | `public/subjects/angkor-wat-3d.html` | Related Archive entries: khmer-time-archive, preah-vihear, cambodia-map, period-angkor. Hub/timeline/map links are valid alternate entry points. |
| Sambor Prei Kuk — Architectural Lab | `public/subjects/sambor-prei-kuk.html` | Related Archive entries: before-angkor, khmer-time-archive, cambodia-map, period-chenla. Hub/timeline/map links are valid alternate entry points. |
| Preah Vihear — The Sacred Mountain Journey | `public/subjects/preah-vihear-3d.html` | Related Archive entries: khmer-time-archive, angkor-wat, cambodia-map. Hub/timeline/map links are valid alternate entry points. |
| Oudong Royal Chedi & Vihara — Architectural Lab | `public/subjects/oudong-royal-lab.html` | Related Archive entries: khmer-time-archive, royal-palace, cambodia-map, period-middle. Hub/timeline/map links are valid alternate entry points. |
| Wat Phnom — The Birth of Phnom Penh | `public/subjects/wat-phnom-3d.html` | Related Archive entries: phnom-penh-map, khmer-time-archive, cambodia-map. Hub/timeline/map links are valid alternate entry points. |
| Royal Palace & Silver Pagoda | `public/subjects/royal-palace-3d.html` | Related Archive entries: phnom-penh-map, national-museum, khmer-time-archive. Hub/timeline/map links are valid alternate entry points. |
| National Museum of Cambodia — Living Digital Museum | `public/subjects/national-museum-3d.html` | Related Archive entries: royal-palace, phnom-penh-map, khmer-time-archive. Hub/timeline/map links are valid alternate entry points. |
| Independence Monument — Vimean Ekareach | `public/subjects/independence-monument-3d.html` | Related Archive entries: phnom-penh-map, khmer-time-archive, memory-archive, period-modern. Hub/timeline/map links are valid alternate entry points. |

Valid pattern: **History → Landmark**, **Timeline → Landmark**, **Cambodia/Phnom Penh map → Landmark**, and **Archive Explorer → Landmark**. Repeated hrefs between these experiences are useful navigation, not duplicate records. The only actual repeated Archive destination target under review is the three-row `#early` group (§3), not these landmark links.

## 13. Metadata Normalization

| Current value | → | Recommended controlled value | Notes |
|---|---|---|---|
| `Cambodian History` | → | `History` | Keep Cambodian history as subject/tag/topic where it adds specificity. |
| `Cambodian Heritage & Landmarks` | → | `Heritage & Landmarks` | Preserve `Cambodia` as location/related place. |
| `Learning Resources` | → | `Learning` | Game/worksheet format remains a separate type/subcategory. |
| `Interactive Experiences` (Brain Lounge collection) | → | `Games & Activities` plus format/collection facets | “Interactive experience” is a cross-cutting format, not exclusive subject category. |
| `Timeline`, `Article`, `Research`, `Landmark`, `Map`, `Lesson`, `Game` | → | `timeline`, `article`, `research`, `landmark`, `map`, `lesson`, `game` | Title case → Phase 2 lower-case vocabulary. |
| `3D Experience` used as `contentType` on flag/solar records | → | `3d-experience` | Keep the category/subject (Culture or Science); do not reclassify a 3D subject as “interactive experiences.” |
| `format: 3D Experience` on eight landmark records | → | `format: 3d-experience` with `contentType: landmark` | Same concept as above, with landmark retained as content type. |
| `Students` | → | `student` | Intended audience, not access. |
| `General learning` | → | `general` | Where combined with `Students`, normalize to `mixed` under the Phase 2 single-value audience schema, not to public access. |
| `Origins / prehistoric Cambodia` | → | `Origins` + topic `prehistoric Cambodia` | Do not invent date precision. |
| `Funan and Chenla`; `Chenla / Early Kingdoms` | → | `Early Kingdoms` + named topic tags `Funan`, `Chenla` | Preserve named subperiods without duplicating era values. |
| `Angkor era`; `Angkor-period heritage` | → | `Angkor Era` | Keep descriptive uncertainty/context in the page content. |
| `Origins to contemporary Cambodia`; `Deep time to present`; `Multiple historical periods` | → | `multi-period` (add to controlled period vocabulary) or omit the single-period field | Do not force a multi-era resource into one chamber. |
| Tag `early kingdoms` vs `Early Kingdoms` | → | `Early Kingdoms` | Same tag occurs with different case on `before-angkor` vs period records. |
| Tags `temple` vs `temples` | → | `temple` (singular controlled concept) | Normalize only after confirming tag semantics across records. |
| Tag/keyword `water system` vs `water systems` | → | `water systems` | Align the singular keyword with the plural tag concept; do not alter page copy. |
| Related place `National Museum` vs `National Museum of Cambodia` | → | `National Museum of Cambodia` (canonical place label; retain alias) | Do not merge the landmark record with any other resource. |
| Missing `accessLevel` on all 29 current records | → | Verified public value, gate-specific value, or `access-review-required` | Must remain independent from `audience`; document mechanisms separately. |

Do not normalize via string replacement alone. Validate title/page copy, route access, and facet meaning before a later catalog edit. Leave empty `relatedPeople` arrays empty when no supported people are recorded.

## 14. Safe Cleanup Candidates

### Group A — Safe to correct later (high-confidence, after Phase 4 approval)

- Add explicit access metadata to the Archive schema/records using Phase 2 evidence; mark unverified routes **ACCESS REVIEW REQUIRED**. This is a catalog metadata correction, not a route change.
- Normalize categories/content-type casing using §13 mapping; retain `format` separately from subject/content type.
- No dangling relationship IDs, missing local media targets, duplicate book files, or duplicate game IDs need correction; none were found in the checked scope.

### Group B — Needs implementation/owner decision

- `period-early-kingdoms` / `period-funan` / `period-chenla`: one chamber destination vs separate future deep-links/tags.
- Canonical hub record title vs page title for `khmer-history-hub`.
- Canonical WriteQuest/WriteCraft display name while preserving `writequest` route and ID.
- Blog feed is retained but not rendered; decide if it remains dormant, becomes a curated feed, or is retired from future use (no deletion now).
- Confirm Reading Room audience/rights policy for the two educator references and direct PDF access expectations.

### Group C — Human review required

- Security/access owner review for teacher-book static markup, private-test question payload routes, and member mini-mock public fallback (§10).
- Decide if the same-video blog posts both remain, with their separate context/URLs, or if one should be canonical.
- Confirm source/licence and author for `30-student-activation-tactics`; confirm audience/licence for `how-to-talk-so-kids-will-listen`.
- Verify external Tense Master and Blogger/video destinations before labeling them valid or surfacing them in search.
- Approve whether the Phase 2 `restricted` classification on `public/data/mini-mock-bank.json` should instead be “member practice, public bundled fallback; answer exposure review.” Keep it distinct from teacher-only answer seals.

Nothing in Group C may be automatically changed by a later cleanup. No delete/merge operation is recommended in this phase.

## 15. Human Review Required

1. **Blog pair:** compare full Blogger post bodies and decide canonical/repost treatment. Evidence of shared YouTube media alone does not settle whether surrounding context differs.
2. **Static teacher resources:** decide whether teacher-only HTML containing inline answers can remain under a public static route with a JavaScript gate, or requires server-side/access-controlled delivery. Do not add it to Archive search meanwhile.
3. **Private tests:** decide acceptable exposure of the question/options payload in static source despite student assignment/auth checks; answer keys are separately sealed. Do not expose the paths through public discovery.
4. **Member mini-mock:** known public fallback contains correct answers/explanations; confirm intended entitlement and whether the practice nature makes this acceptable. This is separate from teacher answer keys.
5. **Book rights/audience:** confirm source/licensing for the educator reference PDFs and intended guest/student visibility.
6. **Names/metadata:** choose canonical hub and WriteQuest/WriteCraft titles; choose whether to keep three Early Kingdoms cards for one hash destination.
7. **External destinations:** check actual Blogger, YouTube and Tense Master endpoints in an authorized network/browser environment.

## 16. Do-Not-Delete List

- Cambodian Heritage Archive Hub (`cambodia-history.html`) and Khmer Time Archive (`khmer-time-archive.html`): related experiences with different jobs.
- Origins Deep Time overview, Origins Data Lab, and Origins timeline chamber: distinct article, research/map, and timeline views.
- Memory Archive (`memory-archive-1975-1979.html`) and Modern Cambodia timeline: focused source-led archive vs broad era experience.
- Eight standalone landmark experiences and their repeated links from hub, timeline, Cambodia map and Phnom Penh map; preserve all alternate entry points.
- `period-*` chamber anchors, especially the three `#early` cards, until the destination/UX choice is approved.
- Public student/activity routes and their private teacher-scored/assignment counterparts: distinct access/scoring workflows; never merge or expose the private copy.
- World Class 1 teacher-book routes and teacher answer materials: do not delete or expose through student Archive discovery; resolve access path first.
- Book PDFs and their linked interactive workbooks: paired media formats, not duplicates.
- Learning Games vs Brain Lounge registry entries, including separate Word Forge and Word Creator records; do not merge registries.
- Guest-sample vs account-gated full-game experiences (three capped Learning Game samples; BrickForge’s one-level sample): preserve the current access distinctions; never create an alternate public route that bypasses them.
- `Cartridge Bay 06`: intentional coming-soon placeholder, not an orphan/dead game.
- The two Broken Promises Blogger entries: retain until human review, notwithstanding the shared media ID.

## 17. Recommended Phase 4 Inputs

Phase 4 should be an approved implementation phase, not automated cleanup. Recommended order:

1. Obtain decisions for §15 access, rights, title, blog and shared-hash questions; give Group C items explicit owner sign-off.
2. Resolve public-static access policy for teacher-book HTML, private-test payloads, and member mini-mock before adding any of them to public search/Archive surfaces.
3. Apply only approved, low-risk metadata normalization from §13; preserve the existing catalog IDs/routes and separate audience from access controls.
4. Choose a treatment for the shared Early Kingdoms anchor (retain labels, provide distinct deep links, or consolidate only after approval).
5. Keep the Blog feed excluded from the Archive unless an owner approves a curated, route-checked feed; do not merge its posts automatically.
6. Add integrity checks for unique route targets vs alias records, access metadata, registry route existence and public/private exclusion. Preserve the existing history/landmark links and test them after any authorized catalog change.

### Phase 3 validation checklist

- [x] Suspected duplicates compared rather than assumed: **yes**.
- [x] Two blog posts reviewed against local feed/source references: **yes; same media established, post-body/canonical decision remains human**.
- [x] Orphan states classified: **yes**.
- [x] Broken routes/references checked: **yes; no confirmed local break; external URLs unverified**.
- [x] All 29 Archive records included: **yes; record table in §7**.
- [x] All 17 books covered: **yes**.
- [x] Both game registries reviewed separately: **yes**.
- [x] Access boundaries checked: **yes; potential static-content risks documented; no Archive leak found**.
- [x] Private teacher resources remain out of public Archive discovery: **yes**.
- [x] Gated game routes remain gated in the inspected code: **yes; external Tense Master unverified**.
- [x] History overlap not consolidated: **yes**.
- [x] Landmark alternate-entry paths preserved: **yes**.
- [x] Metadata inconsistencies documented with current → controlled values: **yes**.
- [x] Human review remains open where evidence is insufficient: **yes**.
- [x] Do-not-delete list included: **yes**.
- [x] No production content deleted/moved/rewritten; routes and registries unchanged: **yes**.
- [x] Existing relevant tests: **13 files, 169 tests passed**.
- [x] Local route/media checks: **29 Archive targets, 158 subject-page assets, 17 PDFs, declared covers, local game routes/covers; no missing local targets**.
- [x] `git diff --check`: **passed**.
