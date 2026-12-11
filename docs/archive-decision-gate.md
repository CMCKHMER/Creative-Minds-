# Archive Decision Gate — Phase 3.5

**Purpose:** capture unresolved Phase 3 decisions before Phase 4. This is a decision aid, not authorization to change content, access controls, routes, metadata, registries, or Archive behavior. The Phase 1 inventory, Phase 2 classification, and Phase 3 audit remain authoritative.

**State preserved:** Phase 3 reviewed 29 Archive records, 17 books, and the two game registries; its focused 13-file/169-test suite passed; `git diff --check` passed; no missing local targets were found within the checked scope; external destinations remain unverified; no production resources/metadata/routes/registries were changed; Phase 4 has not started.

## Decision priority and gate result

- **BLOCKER** means a resource must not be represented as publicly discoverable until the decision is resolved or the stated exclusion is enforced. It does **not** automatically block a generic Phase 4 data model/index foundation.
- **IMPORTANT** means resolve before exposing the affected discovery/link/feed to users. A conservative record state can be modeled in Phase 4 first.
- **DEFERABLE** means the uncertainty can remain explicit (`unknown`, `unclassified`, `access-review-required`, related/alias state) without unsafe publication or loss.

### Must resolve before Phase 4

**No content-owner decision is an unconditional blocker to starting a Phase 4 foundation**, if Phase 4 honors the safe defaults and constraints below. The data model must be able to represent unknown/unclassified metadata, access-review state, typed relationships, and duplicate/alternate-entry status; the public index must exclude unapproved access-sensitive records. If Phase 4 cannot enforce those states, pause public indexing until it can.

The following are **resource-level blockers to public inclusion**, not blockers to building the model: teacher-book pages, private teacher-scored tests, the member mini-mock bank, unverified Reading Room/book access or rights, and any Archive record whose route/access is not verified. Do not make their visibility a prerequisite for the whole project.

### Can proceed using safe defaults

The Phase 4 foundation can proceed while the Early Kingdoms cards, Blogger pair, dormant feed, title conflicts, external URL checks, book provenance questions, and metadata normalization decisions remain open—provided it preserves, labels, excludes, and does not merge/delete the records as stated here.

## Decision register

| ID | Resource | Issue | Current Classification | Priority | Evidence | Safe Default | Human Decision Required | Phase 4 Constraint |
|---|---|---|---|---|---|---|---|---|
| `ARCH-DEC-001` | Current Archive catalog, especially `origins-deep-time`, `before-angkor`, `sambor-prei-kuk`, `oudong-lab`, `solar-system`, and `reading-room` | Access field is absent on all 29 production records; Phase 2 did not guest-verify these six routes. | `ACCESS REVIEW REQUIRED` / unknown access | **BLOCKER for public inclusion; not for model foundation** | Phase 3 §7: no `accessLevel` on 29 records. Phase 2 §4: the six routes are not on its explicitly guest-verified route list. | Use `access-review-required`; **DO NOT INCLUDE IN PUBLIC ARCHIVE DISCOVERY** until route access is verified. Preserve tested public routes as public only where Phase 2 evidence supports it. | Confirm the six routes’ intended audiences and actual access/gate behavior, or authorize their continued exclusion pending later verification. | Model `audience` separately from access; store explicit unknown/review status and gate mechanisms; filter these records from public discovery. Do not infer public access from `public/` paths. |
| `ARCH-DEC-002` | World Class 1 Teacher Book — 14 pages under `public/gep/world-class-1/` | Teacher-only material includes inline answers in static HTML; client-side gate may not protect direct source. | Teacher-only intent; **ACCESS REVIEW REQUIRED** for actual static delivery | **BLOCKER for public inclusion** | Phase 3 §10: all pages load `teacher-gate.js`; unit pages include answer-bearing content in HTML source; repository gate is client-side, not server-side route authorization. | Keep outside public Archive/search; do not link or expose answer content. Treat static delivery as unverified, not secured. | Should these pages remain on public static routes behind the current gate, or require an access-controlled/server-side delivery path? | Exclude from public index; never index answer-bearing markup. Do not alter gate or pages in this phase. Any later decision about delivery is separate from Archive metadata. |
| `ARCH-DEC-003` | `public/biweek-planner/tests/private/*.html` — 47 teacher-scored/private copies | Question/options payload is embedded in static HTML before assignment/auth runtime checks. | Private/teacher-scored workflow; `ACCESS REVIEW REQUIRED` for raw-source confidentiality | **BLOCKER for public inclusion** | Phase 3 §10 sample `9a-w2-orientation.html` contains `window.CMC_PRIVATE_TEST`; `noindex,nofollow` is not access control. The checked sample did not contain its answer key; answer seals are separate. | Keep every private path out of public discovery. Preserve student assignment/auth and teacher scoring gates; do not expose the question payload through Archive/search. | Is the question/options payload acceptable on a publicly retrievable static path, or must it be delivered behind stronger access control? | Exclude all private test paths and payloads from public indexing. Do not merge with the visible student tests. Preserve distinction between question content and separately sealed answers. |
| `ARCH-DEC-004` | `public/data/mini-mock-bank.json` and member mini-mock fallback | Public bundled fallback contains answer indices/explanations, although the feature first tries a member-only Edge Function. | Known public static answer exposure; practice/member entitlement unresolved; **ACCESS REVIEW REQUIRED** | **BLOCKER for public Archive inclusion** | Phase 3 §10: 8 practice questions contain `correctIndex` and `explanation`; `src/lib/memberMock.ts` falls back to the public file. Audit explicitly distinguishes this from teacher answer keys. | Do not list/index the bank or its questions in public Archive discovery. Preserve the distinction from teacher-only answer seals. | Is this practice bank intentionally public/self-scored, or should it remain member-only / conceal answers until completion? | Exclude from public Archive. Preserve its separate classification and do not relabel it as teacher-only answer material without evidence. Any access-system changes require separate approval. |
| `ARCH-DEC-005` | Reading Room and all 17 library PDF records | Phase 2 assigns `access-review-required` because static PDF placement does not establish download policy; the Reading Room has no sign-in check. | `ACCESS/RIGHTS REVIEW REQUIRED` | **BLOCKER for new public Archive discovery until scope/access approved** | Phase 3 §8/§10: PDFs are under `public/library/books/`; Reading Room opens without sign-in; `canDownloadCopy()` is not used by that view. All 17 files exist, but that does not establish distribution permission. | Do not infer public permission from the file path. Keep any not-yet-approved book out of new public discovery; retain explicit unknown access/rights state. | Confirm intended guest/student visibility and direct-PDF/download policy for the collection, or approve a record-by-record allowlist. | Archive search/index must enforce per-record access/rights eligibility; no change to Library behavior or files in Phase 3. |
| `ARCH-DEC-006` | `how-to-talk-so-kids-will-listen` — *How to Talk So Kids Will Listen & Listen So Kids Will Talk* | Parent/educator reference; publication/hosting permission and student discoverability are uncertain. | **ACCESS/RIGHTS REVIEW REQUIRED** | **BLOCKER for public inclusion of this book** | Phase 3 §8/§10: `Parents & teachers` shelf; static PDF is publicly readable; no sign-in check in Reading Room. | Do not promote through public Archive discovery until rights and intended audience are confirmed. | Confirm hosting/publication permission and whether student discovery is intended. | Keep audience distinct from technical access; block publication while rights/audience remain unknown. |
| `ARCH-DEC-007` | `30-student-activation-tactics` — *30 Student Activation Tactics You Need to Know* | Author is blank; source/licence and intended audience need confirmation. | Human review; **ACCESS/RIGHTS REVIEW REQUIRED** | **BLOCKER for public inclusion of this book** | Phase 3 §8/§15: author blank and rights/source require confirmation; shelf is `Parents & teachers`; PDF is publicly readable. | Exclude from public Archive discovery until provenance, permission, and audience are confirmed. | Identify author/source and confirm licence/hosting permission and intended reader. | Preserve unknown author/rights values; do not invent metadata or treat the shelf label as an access gate. |
| `ARCH-DEC-008` | Tense Master — external game destination | External route availability and access behavior have not been verified. | External-unverified; **ACCESS REVIEW REQUIRED** before surfacing | **IMPORTANT** | Phase 3 §§6, 9–10: `https://cmckhmer.github.io/TenseMaster/` was not fetched; game gate/availability is unknown. No broken URL was confirmed. | Keep the external destination unverified and omit it from public search until an authorized check. Do not call it dead. | Verify destination availability, audience, and access behavior in an authorized network/browser environment. | External routes need an explicit verification state; do not assume valid or broken. Preserve current game registry and gate. |
| `ARCH-DEC-009` | `period-early-kingdoms`, `period-funan`, `period-chenla` | Three distinct records share `khmer-time-archive.html#early`; no distinct Funan/Chenla deep-link destination. | **POSSIBLE DUPLICATE / alternate discovery labels** | **DEFERABLE** | Phase 3 §§2–3, 7: unique IDs/titles; common JS-controlled target; chamber has separate Funan/Chenla content/stages. | **KEEP ALL THREE**. Represent their shared target and relationship; do not delete or merge. | Keep three cards, later create distinct anchors, or retain one chamber record plus named tags? | Model shared route/hash aliases and typed relationships; preserve IDs and alternate entry points until an approved UX decision. |
| `ARCH-DEC-010` | Nov. 16 and Dec. 22, 2025 Blogger posts: *The Broken Promises Dark Gothic Version* | Same video, different post IDs/routes; source post bodies and canonical intent unknown. | **MEDIA EDITION / POSSIBLE DUPLICATE; REQUIRES HUMAN REVIEW** | **IMPORTANT before any blog feed/search exposure; DEFERABLE otherwise** | Phase 3 §4: shared YouTube ID `R21iV0FBoX8`, distinct Blogger IDs/URLs/dates, empty local snippets, no post body. No internal links to either individual post; `BlogSection.tsx` links to Blogger home and does not render the feed. | **KEEP BOTH — HUMAN REVIEW REQUIRED**. Keep feed entries out of Archive discovery unless approved and externally checked. | Compare full post bodies/context and decide whether both are intentional editions/reposts or whether one canonical route should be used. | Never merge/delete automatically. Retain both IDs/routes and shared-media relationship until explicit decision. |
| `ARCH-DEC-011` | Public Bi-weekly tests vs the 47 `private/` teacher-scored copies | Similar/same names may represent paired tests, but scoring, assignment and access workflows differ; pairwise equivalence was not established. | Related access versions; possible-duplicate review in Phase 2; **not confirmed duplicates** | **IMPORTANT before any cross-link or discovery expansion; DEFERABLE for model work** | Phase 3 §§2–3, 10: private copies use teacher-scoring and assignment/auth flows; only a sample payload was inspected for exposure. Phase 1/2 warn not to merge. | Keep public and private variants separate; never expose private paths. | If a future workflow needs a relationship, review each specific pair’s payload, scoring, and gate behavior. No global merge decision is justified. | Represent `related`/variant edges only when evidenced; preserve distinct access labels and routes. Do not treat title similarity as duplication. |
| `ARCH-DEC-012` | `khmer-history-hub` record vs `public/subjects/cambodia-history.html` title | Record title “Cambodian Heritage Archive Hub” conflicts with route title/visible h1 “Khmer Time Archive.” | Naming/metadata decision | **DEFERABLE** | Phase 3 §7: route is documented as the hub; page title/h1 use timeline branding. Hub and timeline are distinct experiences. | Preserve route, function, and current source names; do not infer a canonical title. | Choose canonical display title before any title normalization. | Keep hub and timeline as separate related records; title may remain `unknown`/source-specific until approved. |
| `ARCH-DEC-013` | `writequest` game registry card and `public/writequest.html` | Registry says “WriteQuest”; page title/logo say “WriteCraft”; gate/instructions/score slug still say WriteQuest. | Naming/metadata decision; not a duplicate | **DEFERABLE** | Phase 3 §9 records the conflicting names and same route/ID. | Keep both references, ID, and route unchanged; do not silently rename. | Choose canonical product/display name. | Preserve registry identity and URL; apply only explicitly approved presentation changes in a later phase. |
| `ARCH-DEC-014` | `public/blog/posts.json` (eight external posts) | Feed is retained but dormant in the UI; future retention, curation, or retirement is undecided. | Dormant feed / possible legacy candidate; approval required before retirement | **IMPORTANT before exposing feed; DEFERABLE otherwise** | Phase 3 §§5, 14: `BlogSection.tsx` links only to Blogger landing page and does not render individual feed entries. Posts are not Archive candidates by default. | Keep source data unchanged and excluded from Archive discovery. Do not delete as an “orphan.” | Leave dormant, curate as a feed, or retire the data in a separately approved phase? | No feed indexing or removal without approval, educational curation, route checks, and preservation of the two reviewed posts. |
| `ARCH-DEC-015` | Blogger, YouTube, and other external blog/media destinations | Actual endpoint availability, linked-post context, and link integrity remain unverified. | External-unverified; not a confirmed broken route | **IMPORTANT before public search/link surfacing** | Phase 3 §§4, 6: no external fetch; sandbox did not permit these destinations; no broken external URL was confirmed. | Do not label as valid or dead; keep out of new public discovery until checked. | Verify the Blogger pages/video references and approve external-link treatment. | Store verification state/date; never infer brokenness from lack of local fetch. This decision does not resolve the two-post canonical question (`ARCH-DEC-010`). |
| `ARCH-DEC-016` | Archive controlled vocabulary and metadata mappings in Phase 3 §13 | Some proposals need semantic confirmation (e.g. singular/plural tags); categories/types and casing are not normalized. | Proposed normalization; semantics partly uncertain | **DEFERABLE** | Phase 3 §13 gives current → recommended mappings and warns against string replacement; tag concepts need confirmation. Unknown values are explicitly allowed by Phase 2 schema. | Preserve source values; use `unknown`/`unclassified` rather than inventing values. Do not normalize automatically. | Approve mappings and confirm tag semantics when ready to migrate metadata. | Keep source-of-truth values and normalized fields distinguishable; no forced period/place/person values. |
| `ARCH-DEC-017` | Listening/media files and other supporting media | Some files lack consistent parent, rights, caption, and context relationships; not confirmed orphans. | Relationship/rights review; supporting media, not standalone Archive records | **DEFERABLE** | Phase 3 §5: listening manifest maps seven tracks; other media lack consistent parent/rights/caption metadata per Phase 1; filenames alone do not establish orphan status. | Keep as supporting assets; do not promote or delete based on filenames. | Map parent lesson/page and confirm rights/caption context before any standalone discovery. | Do not index filename-only media; preserve parent-resource access and rights. |

## Access review details

The following profiles spell out access-sensitive findings without making the owner’s decisions. “Current audience” is the intended audience stated or implied by the inventory, not a permission grant. “Current access” reports repository evidence; it does not certify live-host behavior.

### `ARCH-DEC-001` — Archive records with unverified route access

- **RESOURCE:** Six current catalog routes: `origins-deep-time`, `before-angkor`, `sambor-prei-kuk`, `oudong-lab`, `solar-system`, `reading-room`. Of the other 23 entries, 21 have Phase 2 guest-route evidence or inherit the tested timeline route; the `learning-games` and `brain-lounge` collection records retain their documented gated/limited-sample behavior.
- **CURRENT AUDIENCE:** Educational/student or general-student audience per Phase 2; the Reading Room is student-facing in the existing catalog.
- **CURRENT ACCESS:** Not established for these six by the Phase 2 guest-access route test. Catalog records have no production `accessLevel` field. Do not infer access from a `public/` path.
- **EVIDENCE:** Phase 2 §4 identifies these route families as `access-review-required`; Phase 3 §7 confirms all 29 production records lack explicit access metadata.
- **UNCERTAINTY:** Whether direct routes are guest-accessible, gated, or otherwise subject to restrictions; Reading Room/book access has the separate issues in `ARCH-DEC-005`–`007`.
- **RISK IF EXPOSED:** Public discovery could direct students to a route whose intended access was not verified, or imply a public permission level that the evidence does not support.
- **RECOMMENDED SAFE DEFAULT:** **DO NOT INCLUDE IN PUBLIC ARCHIVE DISCOVERY** until verified; represent as `access-review-required` in the model. Do not alter current gates.

### `ARCH-DEC-002` — World Class 1 teacher book

- **RESOURCE:** 14 static teacher-book pages under `public/gep/world-class-1/`, including index, main, and units 1–12.
- **CURRENT AUDIENCE:** Teachers.
- **CURRENT ACCESS:** Intended teacher-only; each loads a client-side `teacher-gate.js`. Static HTML contains answer-bearing content; server-side protection was not established by repository inspection.
- **EVIDENCE:** Phase 3 §10 documents gate use, inline answer-key toggles, and answer-bearing HTML source.
- **UNCERTAINTY:** Whether deployment protects the static files beyond the client-side gate; whether this access model is acceptable for teacher-only material.
- **RISK IF EXPOSED:** Teacher-only answers/curriculum could be retrieved through direct static-source access and exposed in student search/discovery.
- **RECOMMENDED SAFE DEFAULT:** **DO NOT INCLUDE IN PUBLIC ARCHIVE DISCOVERY**; keep answer-bearing content out of any public index.

### `ARCH-DEC-003` — Private bi-weekly tests

- **RESOURCE:** 47 files in `public/biweek-planner/tests/private/`.
- **CURRENT AUDIENCE:** Teacher-scored/teacher-preview plus assigned students under a private workflow; not ordinary public discovery.
- **CURRENT ACCESS:** Intended private; inspected sample requires account/assignment checks at runtime, but question/options payload is already embedded in static HTML. The checked sample did not contain the answer key; answer seals are separate.
- **EVIDENCE:** Phase 3 §10 sample `9a-w2-orientation.html` exposes `window.CMC_PRIVATE_TEST` in source before the runtime checks; `noindex,nofollow` is not authorization.
- **UNCERTAINTY:** Whether question/options being retrievable from the static source is acceptable under the intended privacy model; no claim is made that all 47 payloads were individually inspected.
- **RISK IF EXPOSED:** Private assessment questions may be copied or found outside assigned student workflows; public indexing could reveal the private test route and confuse it with practice content.
- **RECOMMENDED SAFE DEFAULT:** **DO NOT INCLUDE IN PUBLIC ARCHIVE DISCOVERY**; preserve gates and private designation; do not merge with public test pages.

### `ARCH-DEC-004` — Member mini-mock fallback

- **RESOURCE:** `public/data/mini-mock-bank.json` and the member mini-mock feature.
- **CURRENT AUDIENCE:** Practice users/member feature; exact entitlement expectation is unresolved. It is not a teacher answer key.
- **CURRENT ACCESS:** Public static JSON is available as the fallback; it contains eight questions, `correctIndex`, and explanations. The client first attempts a member-only Edge Function.
- **EVIDENCE:** Phase 3 §10 describes the fallback and confirms answer data in the public bank; encrypted teacher answer seals are separate.
- **UNCERTAINTY:** Whether a public self-scored practice bank is intended, or whether member entitlement/answer concealment is expected.
- **RISK IF EXPOSED:** If intended member-only or answers should be withheld, the bundled fallback defeats that expectation; discovery could misrepresent the resource’s access.
- **RECOMMENDED SAFE DEFAULT:** **DO NOT INCLUDE IN PUBLIC ARCHIVE DISCOVERY** until its entitlement is confirmed. Keep it classified separately from teacher-only answer materials.

### `ARCH-DEC-005`–`007` — Reading Room and educator-reference PDFs

- **RESOURCE:** All 17 library PDF records for collection-level access review; specifically `How to Talk So Kids Will Listen & Listen So Kids Will Talk` and `30 Student Activation Tactics You Need to Know` for rights/audience review.
- **CURRENT AUDIENCE:** Catalog shelves identify 15 student/fiction/graded readers and two `Parents & teachers` references; the two references are not established as student reading.
- **CURRENT ACCESS:** PDFs are under `public/library/books/`; the Reading Room is publicly readable and does not call `canDownloadCopy()`. No sign-in check was found in the inspected component.
- **EVIDENCE:** Phase 3 §§8 and 10; Phase 2 §8 marks library access `access-review-required` because static PDF placement does not prove download permission.
- **UNCERTAINTY:** Collection download/guest policy; rights/hosting permission and student discoverability for the two educator references; source/licence and blank author for the activation-tactics book.
- **RISK IF EXPOSED:** Unapproved distribution or student-facing promotion of educator material; public discovery could incorrectly signal that hosting/licensing and reader suitability were approved.
- **RECOMMENDED SAFE DEFAULT:** **DO NOT INCLUDE any not-yet-approved book in new public Archive discovery**. Keep audience/access/rights unknown until the collection policy or per-book allowlist is approved. This gate does not itself change the existing Reading Room.

### Existing restricted resource — bi-weekly teacher answer seals (no unresolved exposure finding reported)

- **RESOURCE:** `public/biweek-planner/answer-seals.json` and `answer-seal.js`.
- **CURRENT AUDIENCE:** Verified teachers using the teacher answer workflow.
- **CURRENT ACCESS:** The JSON contains `epk`/`iv`/`ct` ciphertext; the client retrieves the private key from Firestore `teacher_secrets/answer-seal` under verified-teacher rules.
- **EVIDENCE:** Phase 3 §10 found no plaintext answer-key exposure in the inspected files.
- **UNCERTAINTY:** Repository source review does not prove live-host behavior; Phase 3 did not report a plaintext exposure finding.
- **RISK IF EXPOSED:** If plaintext or keys were exposed, teacher-only answer material could be disclosed.
- **RECOMMENDED SAFE DEFAULT:** Preserve as restricted; keep out of public Archive discovery. No new human decision is requested by the Phase 3 evidence unless a later review contradicts it.

### `ARCH-DEC-008` — Tense Master external game

- **RESOURCE:** `https://cmckhmer.github.io/TenseMaster/`.
- **CURRENT AUDIENCE:** Student game, Grades 5–12, per registry metadata.
- **CURRENT ACCESS:** External availability and gate behavior are unverified.
- **EVIDENCE:** Phase 3 §§6 and 9; no external fetch was made and no broken destination was confirmed.
- **UNCERTAINTY:** Whether the destination is live, intended for the listed audience, and gated consistently with the rest of the games.
- **RISK IF EXPOSED:** Search may point users to an unavailable or unexpectedly accessible destination; external access may not match the registry’s intended model.
- **RECOMMENDED SAFE DEFAULT:** Keep external-unverified and out of public search until verified; do not label it dead.

### `ARCH-DEC-015` — Blogger/YouTube endpoints

- **RESOURCE:** The two Blogger URLs in `ARCH-DEC-010` and their shared YouTube video ID `R21iV0FBoX8`.
- **CURRENT AUDIENCE:** General/unknown external blog/media audience in the Phase 2 classification.
- **CURRENT ACCESS:** Local feed records URLs and a shared media ID; live endpoint/link availability was not checked.
- **EVIDENCE:** Phase 3 §§4 and 6; outbound destinations were not fetched.
- **UNCERTAINTY:** Availability and current destination/content; this is separate from whether the two post bodies are duplicates.
- **RISK IF EXPOSED:** Broken or changed external links could be surfaced as verified; content context/rights are not established by local metadata.
- **RECOMMENDED SAFE DEFAULT:** Do not add to public Archive discovery until verified and curated; do not infer a dead link.

## Duplicate review

### `ARCH-DEC-009` — Early Kingdoms shared destination

- **ITEM A:** `period-early-kingdoms` — “Early Kingdoms — Funan & Chenla”.
- **ITEM B:** `period-funan` — “Funan — Water & Exchange”.
- **Related item:** `period-chenla` — “Chenla — Power Moves Inland”.
- **KNOWN RELATIONSHIP:** Three Archive discovery records for the Early Kingdoms timeline chamber.
- **EVIDENCE:** All three have unique IDs/titles but share `./khmer-time-archive.html#early`; the JS-controlled chamber contains distinct Funan and Chenla content/stages.
- **WHY IT MAY BE DUPLICATE:** All cards land on one undifferentiated `#early` target, so individual Funan/Chenla cards do not currently reach unique states.
- **WHY IT MAY NEED TO REMAIN SEPARATE:** The titles/IDs describe distinct historical facets, and the chamber has separate Funan/Chenla material. These can be valid alternate discovery labels.
- **SAFE DEFAULT:** **KEEP ALL THREE**; retain their IDs/links and represent shared destination/related facets. Do not consolidate without approval.

### `ARCH-DEC-010` — The Broken Promises posts

- **ITEM A:** *The Broken Promises Dark Gothic Version*, Nov. 16, 2025 — `https://creativemindscambodia.blogspot.com/2025/11/the-broken-promises-dark-gothic-version.html` (Blogger ID suffix `4887429594774597193`).
- **ITEM B:** *The Broken Promises Dark Gothic Version*, Dec. 22, 2025 — `https://creativemindscambodia.blogspot.com/2025/12/the-broken-promises-dark-gothic-version.html` (Blogger ID suffix `4315835281770312947`).
- **KNOWN RELATIONSHIP:** Same subject/title and same linked video/media ID; distinct dated Blogger entries.
- **EVIDENCE:** Both local feed records have `media=video`, empty snippets, the same YouTube ID `R21iV0FBoX8` and corresponding thumbnail; post IDs and URLs differ. No post body/full embed is in the local feed. Repository search found no internal links to either post URL; `BlogSection.tsx` links to the Blogger home page and does not render this feed.
- **WHY IT MAY BE DUPLICATE:** Same title, video, and thumbnail across two publication dates could indicate a repost or redundant edition.
- **WHY IT MAY NEED TO REMAIN SEPARATE:** Distinct post IDs/URLs/dates may contain different surrounding text, credit, context, publication intent, or an intentional edition; the bodies were not reviewed.
- **CURRENT DUPLICATE CLASSIFICATION:** **MEDIA EDITION / POSSIBLE DUPLICATE; REQUIRES HUMAN REVIEW**. No confirmed exact duplicate.
- **SAFE DEFAULT / RECOMMENDATION:** **KEEP BOTH — HUMAN REVIEW REQUIRED**. Compare the actual bodies and canonical intent before any later choice. Do not merge, delete, or rename by inference.

### `ARCH-DEC-011` — Public/private test variants

- **ITEM A:** Visible `public/biweek-planner/tests/*.html` student/practice routes.
- **ITEM B:** Corresponding-looking `public/biweek-planner/tests/private/*.html` teacher-scored/assignment variants.
- **KNOWN RELATIONSHIP:** Names/content may be paired; private variants have distinct scoring and access flow.
- **EVIDENCE:** Phase 3 §2 says private paths use assignment/teacher-scoring flow; the audit did not justify all-pairs comparison as cleanup. Phase 1 reports 47 private copies and 49 visible test paths.
- **WHY IT MAY BE DUPLICATE:** Some pairs share or closely resemble test names and question themes.
- **WHY IT MAY NEED TO REMAIN SEPARATE:** Teacher scoring, assignment/auth, preview, and student submission differ; question similarity does not make workflows interchangeable.
- **SAFE DEFAULT:** Keep both variants separate; no automatic matching, merge, deletion, or public exposure of private copies.

## Do-not-delete protections

These protections are inherited from Phase 3 §16. They must become Phase 4 constraints; this list is not a deletion authorization.

### Protected Related Content

- Cambodian Heritage Archive Hub (`cambodia-history.html`) and Khmer Time Archive (`khmer-time-archive.html`): complementary hub and chronological timeline.
- Origins Deep Time overview, Origins Data Lab, and Origins timeline chamber: distinct article, research/map, and timeline experiences.
- Memory Archive (`memory-archive-1975-1979.html`) and Modern Cambodia timeline: focused source-led remembrance vs broad era experience; preserve sensitivity notes.
- Eight standalone landmark experiences: Angkor Wat, Sambor Prei Kuk, Preah Vihear, Oudong, Wat Phnom, Royal Palace, National Museum, Independence Monument.
- Book PDFs and linked interactive workbooks: paired formats, not duplicate catalog books.

### Protected Alternate Entry Points

- Hub/timeline/Cambodia map/Phnom Penh map/Archive Explorer links to the eight landmarks; preserve repeated purposeful links.
- All `period-*` chamber anchors, especially `period-early-kingdoms`, `period-funan`, and `period-chenla` at `#early`, until the destination decision is approved.
- Map, timeline, Origins, and Memory Archive navigation paths; a repeated link is not by itself a duplicate resource.

### Protected Public/Private Variants

- Public student/activity routes and private teacher-scored/assignment counterparts; preserve distinct scoring/access workflows.
- World Class 1 teacher-book routes and teacher answer materials: do not delete; also do not expose through student Archive discovery until access review.
- Private bi-weekly test routes and answer-seal materials: retain the existing boundary and keep out of public discovery.

### Protected Interactive Variants

- Learning Games and Brain Lounge remain separate registries; do not merge them, including Word Forge and Word Creator.
- Guest-sample vs account-gated full-game experiences: preserve the three capped Learning Game samples and BrickForge’s one-level sample; do not create a bypass route.
- `Cartridge Bay 06` is an intentional coming-soon placeholder, not a dead game.
- Standalone landmark 3D pages, timeline chambers, maps, and hub views are related but distinct interactions.

### Protected Media Editions

- Both *The Broken Promises Dark Gothic Version* Blogger entries: preserve both until human review despite shared video ID.

### Other Protected Resources

- Listening/media assets remain supporting resources unless parent, rights, caption, and context are established; do not delete as orphans by filename.
- Dormant `public/blog/posts.json` remains unchanged until an approved retention/curation decision; do not retire it as cleanup.
- Existing game guest caps and account gates remain in place.

## Automatic safe defaults for Phase 4

1. **Unknown access:** do not publish/discover publicly; use explicit `access-review-required` and exclude from public results.
2. **Possible duplicate:** keep both; represent known relationship, do not merge/delete.
3. **Related content:** keep both and represent the supported relationship.
4. **Alternate entry point:** preserve it and its route/hash/link.
5. **Teacher-scored private resource:** never expose through public Archive discovery.
6. **Gated resource:** preserve the existing gate and guest-sample limits; Archive must not bypass them.
7. **Unknown metadata:** use `unknown`/`unclassified`; do not invent people, dates, locations, audiences, or rights.
8. **Legacy candidate:** do not remove without explicit approval.
9. **External destination:** record as unverified until checked; if later found broken, do not assume it is dead or remove it until externally verified and reviewed.
10. **No destructive automation:** no dedupe-by-title, route consolidation, registry merge, or metadata normalization by string replacement alone.

## What does not block the Phase 4 foundation

With the above safeguards, Phase 4 can establish a schema and conservative index behavior without deciding:

- whether the Early Kingdoms cards remain three labels, gain separate deep links, or later consolidate (`ARCH-DEC-009`);
- whether both Blogger posts remain canonical, and whether the dormant blog feed is curated or retired (`ARCH-DEC-010`, `ARCH-DEC-014`);
- the canonical hub and WriteQuest/WriteCraft display names (`ARCH-DEC-012`, `ARCH-DEC-013`);
- external Blogger/YouTube/Tense Master availability (`ARCH-DEC-008`, `ARCH-DEC-015`)—keep destinations unverified and out of discovery meanwhile;
- final category/tag normalization (`ARCH-DEC-016`); or
- parent/rights/caption mapping for supporting media (`ARCH-DEC-017`)—keep assets supporting-only.

These are not permission to surface restricted/uncertain resources. Public inclusion remains blocked for the resource groups in `ARCH-DEC-001`–`007` until verified or explicitly approved.

## Validation checklist

- [x] Every Phase 3 human-review item is represented: blog pair; static teacher resources; private tests; mini-mock; book rights/audience; canonical titles/shared hash; external destinations; dormant blog feed; metadata normalization; supporting-media relationship uncertainty.
- [x] Every Phase 3 `ACCESS REVIEW REQUIRED` item is represented: six unverified Archive routes/access-field gap; teacher HTML; private-test payloads; member mini-mock; library/educator PDFs; Tense Master and external destinations.
- [x] Possible duplicates remain unresolved unless supported by direct evidence; defaults are keep both.
- [x] Two blog posts are explicitly represented with titles, routes, dates, IDs, shared media, links evidence, classification, and recommendation.
- [x] Phase 3 do-not-delete protections are preserved and grouped.
- [x] Access-sensitive resources default to conservative handling and exclusion from public discovery.
- [x] No production content, metadata, routes, or registries were changed in this phase; no Archive implementation work began.
- [x] No testable files changed; the prior 13-file/169-test Phase 3 result remains the relevant test result.
- [x] `git diff --check` passed for this documentation change.

**Stop condition:** Phase 3.5 is documentation-only and complete. Do not begin Phase 4 without the user’s explicit approval.
