# Archive Audit Report

**Scope:** repository-wide route/content discovery with a focused inventory of public archive candidates; no source pages were moved, renamed, or deleted. This is a baseline audit, not a claim that every worksheet/media file has been individually reviewed.

## Existing Archive Structure

- The main archive entry is `public/subjects/cambodia-history.html` (the “Khmer Time Archive” hub). It uses a hero/3D scene, five-era rail, then a long set of hand-authored collection cards. It links outward to the time archive, origins lab, spatial map, landmark exhibits, and the 1975–1979 memory experience. Its subject section currently opens with “The archive is growing,” and has no shared search/filter index.
- `public/subjects/khmer-time-archive.html` is the detailed chronological experience: Origins, Early Kingdoms (Funan/Chenla), Angkor, Middle Period, and Modern Cambodia. It has internal navigation, maps, evidence/debate material, historical place models, literature, and some inline interactive modules.
- Complementary public archive experiences include `memory-archive-1975-1979.html`, `origins-deep-time.html`, `origins-data-lab.html`, `before-angkor.html`, `cambodia-map-3d.html`, and standalone landmark experiences in `public/subjects/`.
- Science has its own `science.html` and `solar-system-observatory.html`. Other educational collections are implemented through the app (Reading Room, Resource Library, Learning Games, Brain Lounge, GEP/ISEC, Kid grade pathways) and public files/data (library catalog, assignments, tests and media).
- Navigation is split across the React route table (`src/lib/sitePages.ts`), the separate assistant/search page list (`src/lib/coreSearch.ts`), hard-coded links/cards in static HTML, and map/era datasets. There is not yet a single Archive catalog.
- Project scan found 178 public HTML files and 42 files directly in `public/subjects/`; the latter also includes assets/scripts/styles, not just pages. Media/resources in public include image, audio, video and PDF collections. The wider project contains private/gated lesson/test assets and admin tools which must not become public Archive links.

## Inventory (initial curated baseline)

The durable, structured working inventory is `public/data/archive-catalog.json`. Each entry has an id/title/description, category/subcategory, subject, content type, audience, tags/keywords, local route, and where applicable period/place/relationships/search text. It currently indexes 29 public discovery records: the history hub and each of the five timeline chambers (including Funan and Chenla), related history explainers/research, heritage landmarks, Cambodia/Phnom Penh maps, science/solar-system experiences, and public learning/game entry points. It is intentionally a lightweight discovery index rather than a copy of page bodies or all files.

| Item / group | Type and subject | Current location/category | Proposed category / period / place | Audience & mode | Relationships / audit note |
|---|---|---|---|---|---|
| Khmer Time Archive | Timeline; Cambodian history | `subjects/khmer-time-archive.html`; historic timeline | Cambodian History; Origins–Modern; Cambodia | General; interactive | Primary chronological spine; connects all era chambers and landmark experiences. |
| Origins / Deep Time | Article + timeline; archaeology | `subjects/khmer-time-archive.html#origins`, `origins-deep-time.html`; split across hub and explainer | Cambodian History; origins/prehistory; Cambodia | General/student; informational | Similar topic, different presentation; connect rather than merge. |
| Origins Data Lab | Research / map; archaeology and environment | `subjects/origins-data-lab.html` | Cambodian History + Geography; prehistoric; Cambodia/Tonlé Sap | General/student; interactive | Links to timeline and Cambodia map; site-level assertions and dates should retain their own evidence notes. |
| Before Angkor / Funan / Chenla | Article/timeline; early Cambodian states | `subjects/before-angkor.html`, `khmer-time-archive.html#early` | Cambodian History; Early Kingdoms | General; informational/interactive | Separate overview and detailed era treatment are complementary, not a confirmed duplicate. |
| Angkor era | Timeline; history, architecture, water systems | `khmer-time-archive.html#angkor` | Cambodian History; Angkor | General; interactive | Connects Angkor Wat, Preah Vihear, Sambor/other sites as supported by the content. |
| Middle Period / Oudong | Timeline, literature, debate, 3D architectural lab | `khmer-time-archive.html#middle`, `oudong-royal-lab.html` | Cambodian History + Heritage; Middle Period; Oudong | General; interactive | Timeline retains literature and debate; separate lab is a related deep dive, not duplicate. |
| Modern Cambodia / Memory Archive | Timeline + source-led memory experience | `khmer-time-archive.html#modern`, `memory-archive-1975-1979.html` | Cambodian History; Modern Cambodia / 1975–1979; Cambodia | General/student with sensitive-content notice; informational/interactive | Link as overview → focused remembrance/source experience; distinct scopes. |
| Angkor Wat | Landmark, 3D reconstruction | `angkor-wat-3d.html`, timeline | Heritage & Landmarks; Angkor; Siem Reap | General; interactive | Present in multiple archive entry points; repeated linking, not evidence of duplicate page content. |
| Sambor Prei Kuk | Landmark, architectural 3D lab | `sambor-prei-kuk.html`, timeline | Heritage & Landmarks; archaeological site; Kampong Thom | General; interactive | Linked to Chenla/Early Kingdoms. |
| Preah Vihear | Landmark, 3D journey | `preah-vihear-3d.html`, hub, timeline | Heritage & Landmarks; Angkor-period context; Preah Vihear | General; interactive | Hub and map cross-links; route appears in search data. |
| Oudong Royal Chedi & Vihara | Landmark / architecture lab | `oudong-royal-lab.html`, timeline | Heritage & Landmarks; Middle Period; Oudong | General; interactive | Timeline panel and standalone lab should link both ways. |
| Wat Phnom | Landmark, 3D exhibit | `wat-phnom-3d.html`, hub/map/timeline | Heritage & Landmarks; Phnom Penh | General; interactive | Cross-linked to its city/map and period context. |
| Royal Palace & Silver Pagoda | Landmark, 3D exhibit | `royal-palace-3d.html`, hub/map/timeline | Heritage & Landmarks; Phnom Penh | General; interactive | Multiple routes are useful contextual entry points. |
| National Museum | Museum, 3D exhibit | `national-museum-3d.html`, hub/map/timeline | Heritage & Landmarks; Phnom Penh | General; interactive | Standalone title metadata exists; does not have an h1 heading in the scan (verify semantics/accessibility). |
| Independence Monument | Landmark, 3D exhibit | `independence-monument-3d.html`, hub/map/timeline | Heritage & Landmarks; Phnom Penh / Independence-era context | General; interactive | Link to Modern Cambodia rather than repeat explanatory copy. |
| Phnom Penh City Explorer | City map/tour; geography and heritage | `phnom-penh-3d.html` | Geography + Heritage; Phnom Penh | General; interactive | Seven-stop city experience; connects individual landmark exhibits. |
| Cambodia Spatial Map | Map; geography and history | `cambodia-map-3d.html` and `cambodia-spatial-map.js` (site dataset) | Geography; Cambodia / time layers | General; interactive | Has its own location search, layers and timeline; do not duplicate the full map dataset in the Archive index. |
| Cambodian Flag | 3D media/exhibit | `cambodia-flag-3d.html` | Culture & Society; national symbol | General; interactive | Connect to modern history; title/heading wording differs slightly. |
| Science collection / Solar System Observatory | Science collection + 3D exploration | `science.html`, `solar-system-observatory.html` | Science & Exploration; space/Earth/nature/water | Student/general; mixed informational/interactive | Distinct from Khmer archive, but belongs in a site-wide Knowledge Explorer. |
| Learning Games / Brain Lounge | Games | App routes `#games`, `#brain-lounge`; game registries | Learning Resources / Interactive Experiences | Student/member; interactive | The two game collections serve different purposes; do not collapse them. Access may be gated. |
| Reading Room / Library | Books and interactive workbooks | App route `#library`; `public/library/catalog.json` and files | Learning Resources; Reading | Student; informational/interactive | Catalog already has structured title, author, level, pages, rights and workbook metadata. Not all books are Cambodia-specific. |
| Resources / GEP-ISEC / Kid pathways / assessments | Lessons, worksheets, tests and teacher keys | App routes and `src/data/*`; public planning/test files | Learning Resources, with a separate Teacher Resources view | Student/teacher/member; informational/interactive | Access state and sharing/teacher restrictions must be honored; private files must not be indexed as public. |

## Problems Found

1. **Discoverability:** the hub has a visual era rail and a long card list, but no cross-collection search, subject/category browse, audience view, content-type filter, or result counts. Map search only searches map locations, not the wider collection.
2. **Parallel structures:** `sitePages.ts`, `coreSearch.ts`, static HTML cards, timeline navigation, and the spatial map dataset overlap but have different purposes and coverage. Some standalone archive pages have generic assistant descriptions or are not present in the public archive route registry. This is a source-of-truth inconsistency, not proof of broken direct routes.
3. **Metadata:** the timeline/map contain rich local period/place data, and the library has its own catalog, but general Archive entries lack a shared typed metadata shape. Static-card text is not reliably searchable.
4. **Naming:** “Khmer History Archive,” “Khmer Time Archive,” “Time Portal,” “Origins,” and “Archive Hub” refer to related but distinct destinations without a consistently stated hierarchy. Several hub cards label content as “Lessons,” “Resources,” or “Activities” even when the destinations are primarily a data lab, 3D reconstruction, or city explorer.
5. **Overlap without confirmed duplication:** the history hub, five-era timeline, Before Angkor page, Origins explainer/data lab, and Memory Archive cover related material at different levels. Several landmarks are linked from both the hub and timeline; this is useful redundancy, not duplicate content. Do not delete or merge them automatically.
6. **Audience boundary:** the repo includes public resources alongside teacher keys, private assessment copies, account-gated items, admin routes, and classroom records. A student-facing Archive must explicitly exclude private/admin content and respect existing gates.
7. **Content scope:** the archive has no single way to find science, learning resources, games, cultural heritage, and Cambodian history together. Conversely, most general English readers and unrelated assessment materials should not be misrepresented as Cambodian-history content.
8. **Link/route audit:** key archive links are tested in existing focused integration tests, but the repository has no unified archive-catalog validator. Automated whole-site link health is not established by the discovery pass; all unverified candidates should be labeled for follow-up rather than assumed broken/orphaned.

## Proposed Archive Structure

- **Cambodian History** → Origins & Early Communities → Early Kingdoms (Funan, Chenla) → Angkor Era → Post-Angkor / Middle Period → French Protectorate & Independence → Modern Cambodia → Khmer Rouge period, recovery and contemporary Cambodia (only where source content supports those subdivisions).
- **Cambodian Heritage & Landmarks** → Archaeological Sites & Temples → Royal / Civic Landmarks → Museums & Cultural Sites.
- **Culture & Society** → Religion, language/literature, architecture, arts and daily life (populate only from real content).
- **Geography** → Cambodia maps, Phnom Penh, provinces/regions, rivers and natural geography.
- **Science & Exploration** → Earth, water, ecosystems and space.
- **Learning Resources** → Reading, vocabulary, listening/speaking/writing, grammar, lessons, quizzes, activities and student-facing books.
- **Interactive Experiences** → Maps, timelines, 3D exhibits, simulations, games and research tools; this is a cross-cutting content type, not a mutually exclusive subject category.
- **Teacher Resources** → separate access-aware view for lessons, classroom activities, materials and assessment tools; do not surface private keys or administrative content in student navigation.

## Content to Reorganize (safe initial pass)

- Replace the hub's “archive is growing” framing with an actual Knowledge Explorer and preserve all existing detailed sections and routes.
- Bring the real public history/heritage/map/science/learning entry points into a shared, small metadata index; filter/query that index instead of copying page bodies or map records.
- Link the timeline, sources, places and experiences as related destinations. Keep topical explanatory pages and the timeline as separate views until content comparison confirms duplication.
- Keep teacher-only, member-gated, private and admin destinations out of public/student results unless the existing access model exposes them safely.

## Duplicates, Conflicts, Orphans, and Cautions

- **Potentially overlapping, not confirmed duplicates:** `cambodia-history.html` vs `khmer-time-archive.html`; `before-angkor.html` vs early timeline material; `origins-deep-time.html` vs Origins timeline/lab; Modern timeline vs Memory Archive; repeated landmark cards/links across hub and timeline. Preserve and relate them pending an editorial comparison.
- **Title inconsistencies:** `cambodia-history.html` document title says “Khmer Time Archive” although it functions as the hub; UI uses both Khmer History and Khmer Time naming. `cambodia-flag-3d.html` document title says “Flag Showcase” while its first heading is the generic “Creative Minds Cambodia.” The National Museum page did not expose an h1 in a basic heading scan. These merit accessibility/title refinements, not route changes in this pass.
- **Potential weak discovery:** many public subject experiences are absent from the small curated `KHMER_SUBJECT_PAGES` route set or receive generic fallback search metadata. This weakens global search but is not evidence of broken page routes.
- **Route/link scan:** checked 191 local anchor destinations across the 20 standalone `public/subjects/*.html` pages; no missing target files were found in that set. A markup-only fragment scan flagged 17 fragments, but each reviewed family is handled by page scripts (era selection on the history hub/timeline, city-map selection, the Memory Archive's hash router, or the Angkor deep-link handler), so these are not confirmed dead links. This was not an external-link/media-asset audit. Old/offline lesson files, gated items, and companion assets were not declared unused; broader coverage still needs route/access-aware validation.

## Recommended incremental plan

1. Establish the unified metadata index and searchable/filterable Archive landing surface; verify local routes, search, filters, responsive layout and preservation of the existing 3D/theme controls.
2. Add related-content edges and timeline/place connections using catalog IDs; preserve standalone pages and deep links.
3. Expand catalog coverage to the remaining public learning/science/heritage entries from their source catalogs; add privacy/access-aware route checks and link validation.
4. Consider editorial title/heading cleanup and any duplicate merges only after route/content review.
