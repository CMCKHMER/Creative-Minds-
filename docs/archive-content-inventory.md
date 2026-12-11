# Archive Content Inventory

**Phase:** 1 — Content Discovery. **Date:** 2026-12-06. **No pages or resources were moved, renamed, deleted, or rewritten during this inventory.**

## Phase 0 — Protection checkpoint

- Repository: `CMCKHMER/Creative-Minds-`, current branch `arena/97f5177d-creative-minds`.
- Worktree was clean at inventory start; rollback point is commit `8034c897d5df17e167308788fbc508b9248edd25` (the Archive Knowledge Explorer change). PR #375 is merged.
- Existing Archive entry/route: `public/subjects/cambodia-history.html`; chronological route: `public/subjects/khmer-time-archive.html`; current public metadata source: `public/data/archive-catalog.json`.
- Route/search sources include `src/lib/sitePages.ts`, `src/lib/coreSearch.ts`, `src/lib/searchPages.ts`; archive items, React app pages, and map site data are not currently one common registry. Related existing data structures include `public/library/catalog.json`, `src/data/*`, `src/games/registry.ts`, and `public/subjects/cambodia-spatial-map.js`.
- Shared website elements include the React navigation/sphere and app shell, while the Archive hub/timeline are independent static HTML documents with their own CSS/JS, theme controls, and Three.js/map runtimes. Changes here intentionally avoid these shared systems.
- Existing functionality to protect: Khmer hub night/day theme and era guide, timeline chamber/hash routes, interactive 3D city/map/landmark experiences, public page guest access, game and student/teacher gates, and app sphere navigation.
- Existing rollback workflow: Git branch/commit and pull-request workflow. No new rollback artifacts or branch were created.

## Project-wide discovery summary

- Static HTML inventory: **178 HTML files** in `public/` (including assessments and private teacher-scored copies).
- Subject pages: 20 HTML pages under `public/subjects/`; 22 additional direct files in that directory are CSS/JS/data assets, not records.
- Current Archive metadata index: 29 entries; 7 categories; includes route, title/description, category/subcategory, subject, type/format, audience, tags/keywords, related topics/people/places/content, location/period when present, and interactive status when present. This is a starter index, not the complete project inventory.
- Reading catalog: 17 records. Learning-game registry: 13 learning games and 6 Brain Lounge arcade entries (one is marked coming soon).
- Media inventory across public files: 130 JPG, 16 PNG, 19 WebP, 4 SVG, 3 MP4, 1 WebM, 87 MP3, and 18 PDFs. Media are assets for pages/lessons; most are not standalone Archive records.
- JSON/index sources discovered: archive catalog, library catalog, blog posts, news headlines, listening manifest, mini-mock bank, planner test counts/seals, and Reading Future worksheet/test data.

## Archive-ready and related collections

### A. Existing central Archive records (full current catalog)

| ID | Title | Primary category / subcategory | Content type / format | Period | Location | Audience | Interactive | Route | Related content IDs |
|---|---|---|---|---|---|---|---|---|---|
| khmer-time-archive | Khmer Time Archive | Cambodian History / Chronological timeline | Timeline / unknown | Origins to contemporary Cambodia | Cambodia | Students, General learning | True | ./khmer-time-archive.html | origins-deep-time, before-angkor, angkor-wat, oudong-lab, memory-archive, cambodia-map, khmer-history-hub, period-origins, period-early-kingdoms, period-angkor, period-middle, period-modern |
| origins-deep-time | Origins — Deep Time & Prehistoric Cambodia | Cambodian History / Origins and early communities | Article / unknown | Origins / prehistoric Cambodia | Cambodia | Students, General learning | False | ./origins-deep-time.html | khmer-time-archive, origins-data-lab, cambodia-map |
| origins-data-lab | Origins Data Lab | Cambodian History / Research and archaeology | Research / unknown | Origins / prehistoric Cambodia | Cambodia; Tonlé Sap region | Students, General learning | True | ./origins-data-lab.html | origins-deep-time, khmer-time-archive, cambodia-map, period-origins |
| before-angkor | Before Angkor — The Early Kingdoms of Cambodia | Cambodian History / Early Kingdoms | Article / unknown | Funan and Chenla | Cambodia | Students, General learning | False | ./before-angkor.html | khmer-time-archive, sambor-prei-kuk, cambodia-map, period-funan, period-chenla |
| angkor-wat | Angkor Wat — 3D Heritage Reconstruction | Cambodian Heritage & Landmarks / Temples and archaeological sites | Landmark / 3D Experience | Angkor era | Angkor, Siem Reap province | Students, General learning | True | ./angkor-wat-3d.html | khmer-time-archive, preah-vihear, cambodia-map, period-angkor |
| sambor-prei-kuk | Sambor Prei Kuk — Architectural Lab | Cambodian Heritage & Landmarks / Temples and archaeological sites | Landmark / 3D Experience | Chenla / Early Kingdoms | Sambor Prei Kuk, Kampong Thom province | Students, General learning | True | ./sambor-prei-kuk.html | before-angkor, khmer-time-archive, cambodia-map, period-chenla |
| preah-vihear | Preah Vihear — The Sacred Mountain Journey | Cambodian Heritage & Landmarks / Temples and archaeological sites | Landmark / 3D Experience | Angkor-period heritage | Preah Vihear province; Dângrêk escarpment | Students, General learning | True | ./preah-vihear-3d.html | khmer-time-archive, angkor-wat, cambodia-map |
| oudong-lab | Oudong Royal Chedi & Vihara — Architectural Lab | Cambodian Heritage & Landmarks / Royal and religious heritage | Landmark / 3D Experience | Middle Period | Oudong, Kandal province | Students, General learning | True | ./oudong-royal-lab.html | khmer-time-archive, royal-palace, cambodia-map, period-middle |
| wat-phnom | Wat Phnom — The Birth of Phnom Penh | Cambodian Heritage & Landmarks / Temples and archaeological sites | Landmark / 3D Experience | Post-Angkor / Phnom Penh history | Phnom Penh | Students, General learning | True | ./wat-phnom-3d.html | phnom-penh-map, khmer-time-archive, cambodia-map |
| royal-palace | Royal Palace & Silver Pagoda | Cambodian Heritage & Landmarks / Royal and civic landmarks | Landmark / 3D Experience | Modern Phnom Penh; palace established in the 19th century | Phnom Penh | Students, General learning | True | ./royal-palace-3d.html | phnom-penh-map, national-museum, khmer-time-archive |
| national-museum | National Museum of Cambodia — Living Digital Museum | Cambodian Heritage & Landmarks / Museums and cultural sites | Landmark / 3D Experience | Contemporary heritage institution | Phnom Penh | Students, General learning | True | ./national-museum-3d.html | royal-palace, phnom-penh-map, khmer-time-archive |
| independence-monument | Independence Monument — Vimean Ekareach | Cambodian Heritage & Landmarks / Royal and civic landmarks | Landmark / 3D Experience | Independence and Modern Cambodia | Phnom Penh | Students, General learning | True | ./independence-monument-3d.html | phnom-penh-map, khmer-time-archive, memory-archive, period-modern |
| memory-archive | Memory Archive — Cambodia 1975–1979 | Cambodian History / Khmer Rouge period and remembrance | Research / unknown | 1975–1979 | Cambodia | Students, General learning | True | ./memory-archive-1975-1979.html | khmer-time-archive, independence-monument, cambodia-map, period-modern |
| phnom-penh-map | Phnom Penh 3D City Explorer | Geography / Cities and urban geography | Map / unknown | Multiple historical periods | Phnom Penh | Students, General learning | True | ./phnom-penh-3d.html | wat-phnom, royal-palace, national-museum, independence-monument, cambodia-map |
| cambodia-map | Cambodia 3D Spatial Archive | Geography / Maps and regions | Map / unknown | Deep time to present (map layers) | Cambodia | Students, General learning | True | ./cambodia-map-3d.html | phnom-penh-map, origins-data-lab, khmer-time-archive |
| cambodia-flag | Cambodia 3D Flag Showcase | Culture & Society / Symbols and identity | 3D Experience / unknown | Contemporary Cambodia | Cambodia | Students, General learning | True | ./cambodia-flag-3d.html | khmer-time-archive, cambodia-map |
| science | Science — A World Worth Exploring | Science & Exploration / Science collection | Lesson / unknown | unknown | Earth and space | Students, General learning | True | ./science.html | solar-system |
| solar-system | Helios Observatory — Interactive 3D Solar System | Science & Exploration / Space and astronomy | 3D Experience / unknown | unknown | Solar System | Students, General learning | True | ./solar-system-observatory.html | science |
| learning-games | Learning Games | Learning Resources / Games and practice | Game / unknown | unknown | Online | Students | True | ../#games | brain-lounge, reading-room |
| brain-lounge | The Brain Lounge | Interactive Experiences / Games and simulations | Game / unknown | unknown | Online | Students | True | ../#brain-lounge | learning-games |
| reading-room | Reading Room | Learning Resources / Reading and books | Lesson / unknown | unknown | Online | Students | True | ../#library | learning-games |
| khmer-history-hub | Cambodian Heritage Archive Hub | Cambodian History / Archive overview | Article / unknown | unknown | Cambodia | Students, General learning | True | ./cambodia-history.html | khmer-time-archive, cambodia-map, angkor-wat, memory-archive |
| period-origins | Origins — Deep Time & Early Communities | Cambodian History / Origins and early communities | Timeline / unknown | Origins / prehistoric Cambodia | Cambodia | Students, General learning | True | ./khmer-time-archive.html#origins | origins-deep-time, origins-data-lab |
| period-early-kingdoms | Early Kingdoms — Funan & Chenla | Cambodian History / Early Kingdoms | Timeline / unknown | Funan and Chenla | Cambodia | Students, General learning | True | ./khmer-time-archive.html#early | before-angkor, period-funan, period-chenla, sambor-prei-kuk |
| period-funan | Funan — Water & Exchange | Cambodian History / Early Kingdoms | Timeline / unknown | Funan | Cambodia and regional exchange networks | Students, General learning | True | ./khmer-time-archive.html#early | before-angkor, period-early-kingdoms, period-chenla |
| period-chenla | Chenla — Power Moves Inland | Cambodian History / Early Kingdoms | Timeline / unknown | Chenla | Cambodia | Students, General learning | True | ./khmer-time-archive.html#early | before-angkor, period-funan, sambor-prei-kuk, period-early-kingdoms |
| period-angkor | Angkor Era — Cities, Temples & Water | Cambodian History / Angkor Era | Timeline / unknown | Angkor era | Angkor region, Siem Reap province | Students, General learning | True | ./khmer-time-archive.html#angkor | angkor-wat, preah-vihear, khmer-time-archive |
| period-middle | Middle Period — Riverine Capitals & Maritime Exchange | Cambodian History / Post-Angkor / Middle Period | Timeline / unknown | Middle Period | Cambodia; Oudong | Students, General learning | True | ./khmer-time-archive.html#middle | oudong-lab, khmer-time-archive |
| period-modern | Modern Cambodia — Protectorate, Independence & Modernism | Cambodian History / Modern Cambodia | Timeline / unknown | Modern Cambodia | Cambodia; Phnom Penh | Students, General learning | True | ./khmer-time-archive.html#modern | independence-monument, memory-archive, phnom-penh-map |

Metadata field interpretation: absent period/location/relationship values are unknown or not appropriate for the resource, not invitations to infer a value. Tags and keywords are in `public/data/archive-catalog.json`; their brief display is omitted from the table to keep this inventory readable.

### B. Subject/Archive pages — route-level inventory

| Current route/title | Existing role/category | Appropriate classification candidate | Audience / mode | Notes, relationships, discoverability |
|---|---|---|---|---|
| ./angkor-wat-3d.html — Khmer Time Archive — Angkor Wat 3D Exterior & Heritage Reconstruction | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./before-angkor.html — BEFORE ANGKOR — The Early Kingdoms of Cambodia | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./cambodia-flag-3d.html — Cambodia 3D Flag Showcase — Khmer History Archive \| Creative Minds Cambodia | National-symbol exhibit | Culture & Society / National-symbol exhibit | Student/general; interactive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./cambodia-history.html — Khmer Time Archive — Explore Cambodia Through Time \| Creative Minds | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Archive hub with Knowledge Explorer, era rail, and manually curated exhibits; title branding overlaps with timeline name. |
| ./cambodia-map-3d.html — Cambodia 3D Spatial Archive — Khmer History \| Creative Minds Cambodia | Geographic map / place explorer | Geography / Geographic map / place explorer | Student/general; interactive map | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./independence-monument-3d.html — Vimean Ekareach — Independence Monument 3D Exhibit · Creative Minds Cambodia | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./khmer-time-archive.html — Khmer Time Archive — Origins, Early Kingdoms, Angkor, Middle Period & Modern Cambodia | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Five chambers: Origins, Early Kingdoms (Funan/Chenla), Angkor, Middle Period, Modern; includes maps, evidence/debate and history content. |
| ./math.html — Math · Creative Minds Cambodia | Subject page with honest placeholder cards | Other subject, not archive-ready yet / Subject page with honest placeholder cards | Student/general; check completeness | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./memory-archive-1975-1979.html — Memory Archive — Cambodia 1975–1979 \| Khmer Rouge History | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Bilingual, source-led memory archive; sensitive content; hash-routed internal views. |
| ./national-museum-3d.html — National Museum of Cambodia — Living Digital Museum \| Khmer History | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Title exists; initial heading scan found no h1; review semantics/accessibility separately. |
| ./origins-data-lab.html — Khmer Time Archive — Coordinate 01: Origins Data Lab (c. 70,000 BCE – 100 CE) | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./origins-deep-time.html — ORIGINS — Deep Time & Prehistoric Cambodia | History archive / timeline / research / article | Cambodian History / History archive / timeline / research / article | Student/general; public archive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./oudong-royal-lab.html — OUDONG ROYAL CHEDI & VIHARA — Interactive 3D Architectural Lab | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./phnom-penh-3d.html — Khmer Time Archive — Phnom Penh 3D Historical City Explorer | Geographic map / place explorer | Geography / Geographic map / place explorer | Student/general; interactive map | City landmarks are data-driven; deep links handled by JavaScript instead of literal element IDs. |
| ./preah-vihear-3d.html — Preah Vihear — The Sacred Mountain Journey \| Khmer History | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./royal-palace-3d.html — The Royal Palace of Cambodia — 3D Heritage Experience | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./sambor-prei-kuk.html — SAMBOR PREI KUK — Interactive 3D Architectural Lab | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./science.html — Science · Creative Minds Cambodia | Science overview / astronomy experience | Science & Exploration / Science overview / astronomy experience | Student/general; mixed interactive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./solar-system-observatory.html — Helios Observatory — Interactive 3D Solar System | Science overview / astronomy experience | Science & Exploration / Science overview / astronomy experience | Student/general; mixed interactive | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |
| ./wat-phnom-3d.html — Wat Phnom — The Birth of Phnom Penh \| Khmer History 3D Exhibit | Landmark / architectural heritage experience | Heritage & Landmarks / Landmark / architectural heritage experience | Student/general; interactive 3D | Existing direct page; role determined from its heading/title and links. No route relocation proposed. |

### C. Reading Room / books

| Record | Content type | Current source/location | Audience | Current metadata / concerns |
|---|---|---|---|---|
| The Brave Tin Soldier | Book / reading & workbook | Kids readers — `public/library/books/kid-1-the-brave-tin-soldier.pdf` | Students; Kid 1 | Author: Hans Christian Andersen; rights text exists: yes; workbook link: yes |
| Hansel and Gretel | Book / reading & workbook | Kids readers — `public/library/books/kid-2-hansel-and-gretel.pdf` | Students; Kid 2 | Author: Brothers Grimm; rights text exists: yes; workbook link: yes |
| Jack and the Magic Beans | Book / reading & workbook | Kids readers — `public/library/books/kid-3-jack-and-the-magic-beans.pdf` | Students; Kid 3 | Author: Joseph Jacobs; rights text exists: yes; workbook link: yes |
| The Trojan Horse | Book / reading & workbook | Kids readers — `public/library/books/kid-4-the-trojan-horse.pdf` | Students; Kid 4 | Author: Virgil; rights text exists: yes; workbook link: yes |
| Daedalus and Icarus | Book / reading & workbook | Kids readers — `public/library/books/kid-5-daedalus-and-icarus.pdf` | Students; Kid 5 | Author: Ovid; rights text exists: yes; workbook link: yes |
| Heidi | Book / reading & workbook | Kids readers — `public/library/books/kid-6-heidi.pdf` | Students; Kid 6 | Author: Johanna Spyri; rights text exists: yes; workbook link: yes |
| Gulliver's Travels | Book / reading & workbook | Kids readers — `public/library/books/kid-7-gullivers-travels.pdf` | Students; Kid 7 | Author: Jonathan Swift; rights text exists: yes; workbook link: yes |
| Beauty and the Beast | Book / reading & workbook | Kids readers — `public/library/books/kid-8-beauty-and-the-beast.pdf` | Students; Kid 8 | Author: Jeanne-Marie Leprince de Beaumont; rights text exists: yes; workbook link: yes |
| The Gift of the Magi | Book / reading & workbook | Kids readers — `public/library/books/kid-9-the-gift-of-the-magi.pdf` | Students; Kid 9 | Author: O. Henry; rights text exists: yes; workbook link: yes |
| The Last Lesson | Book / reading & workbook | Kids readers — `public/library/books/kid-10-the-last-lesson.pdf` | Students; Kid 10 | Author: Alphonse Daudet; rights text exists: yes; workbook link: yes |
| The Count of Monte Cristo | Book / reading & workbook | Kids readers — `public/library/books/kid-11-the-count-of-monte-cristo.pdf` | Students; Kid 11 | Author: Alexandre Dumas; rights text exists: yes; workbook link: yes |
| Fill-in-the-Blank Stories: Phonics | Book / reading & workbook | Phonics readers — `public/library/books/fill-in-the-blank-stories-phonics.pdf` | Students; Grades K–2 | Author: Linda B. Ross; rights text exists: yes; workbook link: yes |
| Fill-in-the-Blank Stories: Word Families | Book / reading & workbook | Phonics readers — `public/library/books/fill-in-the-blank-stories-word-families.pdf` | Students; Grades K–2 | Author: Linda B. Ross; rights text exists: yes; workbook link: yes |
| Tales from the Arabian Nights | Book / reading & workbook | Graded readers — `public/library/books/tales-from-the-arabian-nights.pdf` | Students; Level 1 · Grade 1 | Author: Edited by David Foulds; rights text exists: yes; workbook link: yes |
| How to Talk So Kids Will Listen & Listen So Kids Will Talk | Book / reading & workbook | Parents & teachers — `public/library/books/how-to-talk-so-kids-will-listen.pdf` | Parents & teachers; exact reader/access audience needs confirmation | Author: Adele Faber & Elaine Mazlish; rights text exists: yes; workbook link: yes |
| 30 Student Activation Tactics You Need to Know | Book / reading & workbook | Parents & teachers — `public/library/books/30-student-activation-tactics.pdf` | Parents & teachers; exact reader/access audience needs confirmation | Author metadata is blank; rights text exists: yes; workbook link: yes |
| Alice's Adventures in Wonderland | Book / reading & workbook | Fiction — `public/library/books/alice-in-wonderland.pdf` | Students; Upper intermediate | Author: Lewis Carroll; rights text exists: yes; workbook link: no |

Current assessment: public reading catalog has title, author, shelf, level, pages, about, rights, cover/file and workbook where present. These records can be reused rather than copied. Most are general/world literature, not Cambodian history; they belong in Learning Resources, not forced into the Cambodian-history category.

### D. Learning games and interactive app collections

| Game/resource | Route/source | Subject / format | Audience / access | Inventory note |
|---|---|---|---|---|
| Reason Lab · Critical Thinking Trainer | ./reason-lab.html | Reading / educational game | Students / Grades 5–12 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Cryo-Vault Lockdown · DNA Bank Escape | ./cryo-lockdown.html | Reading / educational game | Students / Grades 5–10 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Talk to me · Speak to Play | ./voice-quest.html | Speaking / educational game | Students / Grades 1–9 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Word Forge · Prefix & Suffix Workshop | ./word-forge.html | Vocabulary / educational game | Students / Grades 4–9 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| WriteQuest · Guided Writing Studio | ./writequest.html | Vocabulary / educational game | Students / Grades 5–9 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Syntax Clash Pro · Grammar Hacker | ./syntax-clash-pro.html | Grammar / educational game | Students / Grades 5–12 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Listening Scout | `LEARNING_GAMES:listening-scout` | Listening / educational game | Students / Grades 5–9 | Registry metadata includes two audio-backed investigations, duration, instructions, and listening skill; route availability should be validated through the React app. |
| Tense Master · 12 English Tenses | https://cmckhmer.github.io/TenseMaster/ | Grammar / educational game | Students / Grades 5–12 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Affix Architect | `LEARNING_GAMES:affix-architect` | Vocabulary / educational game | Students / Grades 4-7 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Context Clue Sleuth | `LEARNING_GAMES:context-clue-sleuth` | Vocabulary / educational game | Students / Grades 5-8 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Main Idea Mission | `LEARNING_GAMES:main-idea-mission` | Reading / educational game | Students / Grades 6-9 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Verb Relay | `LEARNING_GAMES:verb-relay` | Grammar / educational game | Students / Grades 4-8 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| Sound Match Studio | `LEARNING_GAMES:sound-match` | Early literacy / educational game | Students / Pre-K to Grade 2 | Registry metadata includes description, duration, instructions, badges and skill; some routes external/gated, validate access before indexing. |
| BrickForge | `BRAIN_GAMES:brickforge` | Reflex / arcade | Members / live | Separate Brain Lounge registry; keep distinct from curriculum learning games. |
| Arena Chess 3D | `BRAIN_GAMES:chess3d` | Strategy / arcade | Members / live | Separate Brain Lounge registry; keep distinct from curriculum learning games. |
| Galica | ./arcade/galica/index.html | Shooter / arcade | Members / live | Separate Brain Lounge registry; keep distinct from curriculum learning games. |
| Mafia Noir | ./mafia.html | Deduction / arcade | Members / live | Separate Brain Lounge registry; keep distinct from curriculum learning games. |
| Word Creator | ./arcade/word-creator/index.html | Word / arcade | Members / live | Separate Brain Lounge registry; keep distinct from curriculum learning games. |
| Cartridge Bay 06 | `BRAIN_GAMES:bay-06` | In the workshop / arcade | Members / coming-soon | Separate Brain Lounge registry; keep distinct from curriculum learning games. |

Other route-backed student activities discovered in public files include Reading Future worksheets, Word Forge, WriteQuest, Reason Lab, Cryo-Vault Lockdown, Voice Quest, Syntax Clash, Ghost Mountain reading/quiz, and the standalone arcade pages. Their exact route/title appears in the full public HTML appendix below. TOEFL/GEP/RFC assessment and teacher items are not automatically student-facing Archive records.

### E. Structured content feeds and supporting media

| Source | Items / contents | Candidate type | Audience / access | Notes |
|---|---|---|---|---|
| `public/blog/posts.json` | 8 posts; some titles are “Untitled post”; includes audio/video links | Article / media | General; external destination | Some empty snippets/tags and repeated video title “The Broken Promises Dark Gothic Version” with distinct dates. Possible duplicate/media edition; needs review, do not consolidate. |
| `public/news/headlines.json` | 30 headlines across 4 queries | News/media | General | Includes Cambodia education, country, science/environment and unrelated regional stories; keep news separate from historical archive unless curated. |
| `public/library/catalog.json` | 17 books | Books / reading | Student | Structured metadata as tabulated above; use as canonical book source. |
| `src/data/learningGames.ts` | 13 curriculum/skill games | Game / activity | Student; access varies | Route/skill/grade/duration/description present; games are broader English learning, not primarily Cambodian history. |
| `src/games/registry.ts` | 6 Brain Lounge entries; 5 live, 1 coming-soon | Arcade game | Member/gated; availability required | Separate game collection, status and launch route metadata already exist. |
| `public/audio/listening/manifest.json` + `public/audio/listening/` | 7 manifest entries / 7 MP3 files; 87 MP3 total across all public folders | Listening media | Student/member | Supporting assets, not standalone records; manifest provides track linkage. |
| `public/videos/` | 3 MP4 and 1 WebM across public video paths (one video may be in another collection) | Video/media | General/student | Needs per-file use/caption/route mapping before indexing. |
| `public/assets/images/`, `public/images/`, `public/arcade/art/`, `public/mafia-art/` | Images/cover art | Media assets | Supporting assets | Do not present as records without a linked page, caption/alt text, rights, and educational relevance. |
| `public/biweek-planner/tests/private/` | 47 teacher-scored duplicate-path pages | Assessment / private | Teacher-only | Duplicates corresponding to many visible tests; never surface until route authorization and intended use are reviewed. |

## Full static HTML route inventory (178 files)

The following appendix records every discovered public HTML route by exact path and document title. “Current route group” is a file-location classification only; it does not claim every file belongs in the student Archive. The private test group is intentionally identified separately.

| Path | Document title | Current route group | Audience/access review |
|---|---|---|---|
| `public/arcade/galica/index.html` | GALICA — Arcade Shooter | Game / interactive | Student/member or public; status varies by route |
| `public/arcade/word-creator/index.html` | Word Creator — Aurora Glass | Game / interactive | Student/member or public; status varies by route |
| `public/biweek-planner/index.html` | TOEFL ITP Bi-Weekly Planner · Aii CAP Campus | Teacher planning and tests | Teacher/student; gate and roles apply |
| `public/biweek-planner/tests/11a-w3-paraphrase.html` | Level 11a Week 3 Listening: Paraphrased Answers · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/11c-w3-listening.html` | Level 11c Week 3 Listening: Long Academic Lectures · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w2-orientation.html` | Level 9a Week 2 Orientation Diagnostic · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w3-listening.html` | Listening: Short Conversation Quiz · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w4-grammar.html` | Grammar: Sentence Completion · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w5-reading.html` | Reading: Main Ideas & Details · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w6-listening.html` | Listening: Dialogue Analysis · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w7-grammar.html` | Structure & Grammar: Verb Tenses · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9a-w8-reading.html` | Reading: Vocabulary in Context · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w2-grammar.html` | Grammar: Parallel Structure (B2) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w3-listening.html` | Listening: Inference & Attitude · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w4-reading.html` | Reading: Inference Questions · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w5-grammar.html` | Grammar: Modifiers & Connectors · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w6-listening.html` | Listening: Note-Taking Techniques · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w7-reading.html` | Reading: Reference & Cohesion · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/9b-w8-grammar.html` | Grammar: Parallel Structure, Modifiers & Connectors · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/_template.html` | TOEFL ITP Practice Test | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/business-listening.html` | B2 Business Listening Drill · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/diagnostic.html` | Orientation Diagnostic · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/grammar.html` | Level 9b Parallel Structure · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/inference-listening.html` | Listening · Inference · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w2-listening.html` | ISEC II · Business Listening (B2 + C2) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w2-matching.html` | W2 · Structure: Matching Practice · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w3-grammar.html` | ISEC II · C1 Grammar: Conciseness & Precision · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w3-paraphrase.html` | W3 · Listening: Paraphrasing & Rewording · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w4-inference.html` | Reading: Recognizing Inference — Keep a City Clean · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w4-reading.html` | ISEC II · C2 Reading: Corporate Epistemology · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w5-grammar.html` | Grammar: Mysteries & the Unexplained · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w5-listening.html` | ISEC II · C1 Listening: Innovation in Business · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w6-grammar.html` | ISEC II · C2 Grammar: Advanced Modals & Conditionals · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w6-tone.html` | Speaker Tone & Attitude + Error Correction · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w7-bionics.html` | W7 · Reading: Human Bionics · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w7-reading.html` | ISEC II · C2 Reading: The Algorithmic Enterprise · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w8-ai.html` | W8 · Peer-Led Practice: Adapting to AI · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/isec2-w8-recap.html` | ISEC II · Weekly Recap: Listening, Grammar & Reading · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/prediction-listening.html` | Listening · Prediction · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/private/11a-w3-paraphrase.html` | Level 11a Week 3 Listening: Paraphrased Answers · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/11c-w3-listening.html` | Level 11c Week 3 Listening: Long Academic Lectures · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w2-orientation.html` | Level 9a Week 2 Orientation Diagnostic · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w3-listening.html` | Listening: Short Conversation Quiz · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w4-grammar.html` | Grammar: Sentence Completion · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w5-reading.html` | Reading: Main Ideas & Details · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w6-listening.html` | Listening: Dialogue Analysis · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w7-grammar.html` | Structure & Grammar: Verb Tenses · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9a-w8-reading.html` | Reading: Vocabulary in Context · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w2-grammar.html` | Grammar: Parallel Structure (B2) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w3-listening.html` | Listening: Inference & Attitude · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w4-reading.html` | Reading: Inference Questions · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w5-grammar.html` | Grammar: Modifiers & Connectors · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w6-listening.html` | Listening: Note-Taking Techniques · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w7-reading.html` | Reading: Reference & Cohesion · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/9b-w8-grammar.html` | Grammar: Parallel Structure, Modifiers & Connectors · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/business-listening.html` | B2 Business Listening Drill · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/diagnostic.html` | Orientation Diagnostic · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/grammar.html` | Level 9b Parallel Structure · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/inference-listening.html` | Listening · Inference · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w2-listening.html` | ISEC II · Business Listening (B2 + C2) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w2-matching.html` | W2 · Structure: Matching Practice · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w3-grammar.html` | ISEC II · C1 Grammar: Conciseness & Precision · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w3-paraphrase.html` | W3 · Listening: Paraphrasing & Rewording · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w4-inference.html` | W4 · Reading: Recognizing Inference — Keep a City Clean · TOEFL Drill — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w4-reading.html` | ISEC II · C2 Reading: Corporate Epistemology · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w5-grammar.html` | W5 · Grammar: Mysteries & the Unexplained · TOEFL Drill — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w5-listening.html` | ISEC II · C1 Listening: Innovation in Business · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w6-grammar.html` | ISEC II · C2 Grammar: Advanced Modals & Conditionals · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w6-tone.html` | W6 · Speaker Tone & Attitude + Error Correction · TOEFL Drill — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w7-bionics.html` | W7 · Reading: Human Bionics · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w7-reading.html` | ISEC II · C2 Reading: The Algorithmic Enterprise · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w8-ai.html` | W8 · Peer-Led Practice: Adapting to AI · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/isec2-w8-recap.html` | ISEC II · Weekly Recap: Listening, Grammar & Reading · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/prediction-listening.html` | Listening · Prediction · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/short-conversations.html` | Listening · Short Conversations · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/structure.html` | Level 11b Written Expressions · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week2-grammar.html` | TOEFL Drill (Unit 9-10) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week3-listening.html` | Listening: Chance Discoveries · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week4-reading.html` | Reading: Genes, Health & Longevity · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week5-grammar.html` | Grammar: Conditionals & Agreement · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week6-listening.html` | Listening: Student Athletes · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week7-reading.html` | Reading: How We Name the Stars · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week8-mock.html` | Level 10 TOEFL Mock Test · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week8-recap-grammar.html` | Grammar Drill – Recap (Week 8) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week8-recap-listening.html` | Listening Drill — Recap (Week 8) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/private/week8-recap-reading.html` | Reading Drill – Recap (Week 8) · TOEFL ITP — Private (teacher-scored) | Teacher-scored / private copy | Teacher only; do not surface |
| `public/biweek-planner/tests/rhetorical.html` | Level 11b Rhetorical Purpose · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/short-conversations.html` | Listening · Short Conversations · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/structure.html` | Level 11b Written Expressions · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week2-grammar.html` | TOEFL Drill (Unit 9-10) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week3-listening.html` | Listening: Chance Discoveries · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week4-reading.html` | Reading: Genes, Health & Longevity · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week5-grammar.html` | Grammar: Conditionals & Agreement · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week6-listening.html` | Listening: Student Athletes · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week7-reading.html` | Reading: How We Name the Stars · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week8-mock.html` | Level 10 TOEFL Mock Test · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week8-recap-grammar.html` | Grammar Drill – Recap (Week 8) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week8-recap-listening.html` | Listening Drill — Recap (Week 8) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/biweek-planner/tests/week8-recap-reading.html` | Reading Drill – Recap (Week 8) · TOEFL ITP | Assessment / worksheet | Student; access policy needs verification |
| `public/copyright-notice.html` | Copyright Notice \| Creative Minds Network | Legal / site information | General; not educational Archive content |
| `public/cryo-lockdown.html` | Cryo-Vault Lockdown · DNA Bank — CMC Learning Game | Game / interactive | Student/member or public; status varies by route |
| `public/dev-pick-ghost-mountain.html` | Ghost Mountain · Reading & Quiz — CMC Developer's Picks | Reading and quiz activity | Student; developer-curated route |
| `public/gep/world-class-1/index.html` | World Class 1 — Teacher's Book (Units 1–12) · Creative Minds GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/main.html` | World Class 1 — Teacher's Book · Creative Minds GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit.html` | Unit 1: Who We Are — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit10.html` | Unit 10: Decisions, Decisions — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit11.html` | Unit 11: Rain or Shine — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit12.html` | Unit 12: What's Your Game — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit2.html` | Unit 2: The World Awaits — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit3.html` | Unit 3: The Great Energy Challenge — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit4.html` | Unit 4: The World's a Stage — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit5.html` | Unit 5: No Need to Panic — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit6.html` | Unit 6: In Style — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit7.html` | Unit 7: On the Move — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit8.html` | Unit 8: Think Twice — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/gep/world-class-1/unit9.html` | Unit 9: In the Wild — World Class 1 Teacher's Book · CMC GEP | Teacher curriculum resource | Teacher; route gate needs verification |
| `public/hologram-navigation.html` | Creative Minds Network — Holographic Section Sphere | Navigation shell | General; not an Archive record |
| `public/library/the-hollow-below.html` | The Hollow Below | Reading resource | Student; library catalog is source |
| `public/mafia.html` | Mafia Noir — Solo & Multiplayer | Game / interactive | Student/member or public; status varies by route |
| `public/reason-lab.html` | Reason Lab · Advanced Critical Thinking Trainer | Game / interactive | Student/member or public; status varies by route |
| `public/rfc-change3/dictation.html` | Reading Future Change 3 — Dictation Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc-change3/review-tests.html` | Reading Future Change 3 — Review Tests | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc-change3/unscramble.html` | Reading Future Change 3 — Unscramble Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc-change3/word-list.html` | Reading Future Change 3 — Word List | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc1/dictation.html` | Reading Future Change 1 — Dictation Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc1/unit-test.html` | Reading Future Change 1 — Unit Test | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc1/unscramble.html` | Reading Future Change 1 — Unscramble Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc1/word-list.html` | Reading Future Change 1 — Word List | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc2/rfc2dic.html` | Reading Future Connect 2 — Dictation Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc2/rfc2un.html` | Reading Future Connect 2 — Unscramble Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc2/rfc2unittest.html` | Reading Future Connect 2 — Unit Test | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc2/rfc2unitwords.html` | Reading Future Connect 2 — Word List | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/dictation.html` | Reading Future Create 3 — Dictation Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/doctor-fish.html` | Unit 14 · Doctor Fish — Kid 11 Online Homework (Homeworks 1–3) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/review-tests.html` | Reading Future Create 3 — Review Tests | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit12-13-quiz.html` | Units 12–13 Secure Quiz · Version B — Kid 11 Live Worksheet (35 min) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit13hw.html` | Unit 13 · New Homes for Animals · Homeworks 1–3 | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit15-quiz.html` | Unit 15 Secure Live Quiz · DNA Bank — Kid 11 Live Worksheet (30 min) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit15hw.html` | Unit 15 · DNA Bank · Homeworks 1–3 | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit16-quiz.html` | Unit 16 Secure Live Quiz · Domestication — Kid 11 Live Worksheet (30 min) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit16hw.html` | Unit 16 · Domestication — Kid 11 Online Homework (Homeworks 1–3) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit2hw.html` | Unit 2 · Leonardo da Vinci — Kid 11 Online Homework (Homeworks 1–3) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit3hw.html` | Unit 3 · Pocahontas — Kid 11 Online Homework (Homeworks 1–3) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unit4hw.html` | Unit 4 · Walt Disney — Kid 11 Online Homework (Homeworks 1–3) | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/unscramble.html` | Reading Future Create 3 — Unscramble Sheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/rfc3/word-list.html` | Reading Future Create 3 — Live Worksheet | Student worksheet / homework | Student; private answer-key handling varies |
| `public/studio/index.html` | Creative Minds — Studio | Teacher workspace | Teacher; preserve access gates |
| `public/subjects/angkor-wat-3d.html` | Khmer Time Archive — Angkor Wat 3D Exterior & Heritage Reconstruction | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/before-angkor.html` | BEFORE ANGKOR — The Early Kingdoms of Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/cambodia-flag-3d.html` | Cambodia 3D Flag Showcase — Khmer History Archive \| Creative Minds Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/cambodia-history.html` | Khmer Time Archive — Explore Cambodia Through Time \| Creative Minds | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/cambodia-map-3d.html` | Cambodia 3D Spatial Archive — Khmer History \| Creative Minds Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/independence-monument-3d.html` | Vimean Ekareach — Independence Monument 3D Exhibit · Creative Minds Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/khmer-time-archive.html` | Khmer Time Archive — Origins, Early Kingdoms, Angkor, Middle Period & Modern Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/math.html` | Math · Creative Minds Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/memory-archive-1975-1979.html` | Memory Archive — Cambodia 1975–1979 \| Khmer Rouge History | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/national-museum-3d.html` | National Museum of Cambodia — Living Digital Museum \| Khmer History | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/origins-data-lab.html` | Khmer Time Archive — Coordinate 01: Origins Data Lab (c. 70,000 BCE – 100 CE) | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/origins-deep-time.html` | ORIGINS — Deep Time & Prehistoric Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/oudong-royal-lab.html` | OUDONG ROYAL CHEDI & VIHARA — Interactive 3D Architectural Lab | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/phnom-penh-3d.html` | Khmer Time Archive — Phnom Penh 3D Historical City Explorer | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/preah-vihear-3d.html` | Preah Vihear — The Sacred Mountain Journey \| Khmer History | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/royal-palace-3d.html` | The Royal Palace of Cambodia — 3D Heritage Experience | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/sambor-prei-kuk.html` | SAMBOR PREI KUK — Interactive 3D Architectural Lab | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/science.html` | Science · Creative Minds Cambodia | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/solar-system-observatory.html` | Helios Observatory — Interactive 3D Solar System | Archive / subject candidate | General or student; inspect per route |
| `public/subjects/wat-phnom-3d.html` | Wat Phnom — The Birth of Phnom Penh \| Khmer History 3D Exhibit | Archive / subject candidate | General or student; inspect per route |
| `public/syntax-clash-pro.html` | Syntax Clash Pro — Grammar Hacker | Game / interactive | Student/member or public; status varies by route |
| `public/teacher-command-center.html` | Teacher Command Center · CMC Network Hub | Teacher workspace | Teacher; preserve access gates |
| `public/toefl-ibt/TEMPLATE.html` | TOEFL iBT - [SECTION NAME] | Assessment / practice | Student/member; gate needs verification |
| `public/toefl-ibt/index.html` | TOEFL iBT - Complete Test | Assessment / practice | Student/member; gate needs verification |
| `public/toefl-ibt/toefllistening-MIGRATED.html` | TOEFL iBT - Listening Section | Assessment / practice | Student/member; gate needs verification |
| `public/toefl-ibt/toeflreading-MIGRATED.html` | TOEFL iBT - Reading Section | Assessment / practice | Student/member; gate needs verification |
| `public/toefl-ibt/toeflspeaking-MIGRATED.html` | TOEFL iBT - Speaking Section | Assessment / practice | Student/member; gate needs verification |
| `public/toefl-ibt/toeflwriting-MIGRATED.html` | TOEFL iBT - Writing Section | Assessment / practice | Student/member; gate needs verification |
| `public/voice-quest.html` | Talk to me — Speak English to Play \| By Creative Minds Network | Game / interactive | Student/member or public; status varies by route |
| `public/word-forge.html` | The Word Forge — Prefix & Suffix Workshop · Glossy 3D Edition | Game / interactive | Student/member or public; status varies by route |
| `public/writequest.html` | WriteCraft — Guided Writing Studio | Game / interactive | Student/member or public; status varies by route |

## Initial duplication, route, metadata, and navigation observations

- **Related Content, not duplicates:** the history hub, five-chamber timeline, Before Angkor overview, Origins deep-time article, and Origins Data Lab overlap by topic but have different roles; preserve and link pending content comparison.
- **Related Content, not duplicates:** Khmer Time Archive Modern Cambodia section and Memory Archive 1975–1979 differ in scope (overview vs focused source-led memory archive).
- **Repeated navigation:** landmark pages are linked from hub/timeline/map; repeated links are purposeful entry points, not duplicated records.
- **Possible duplicates / needs human review:** 8 external blog posts include two similarly titled “The Broken Promises Dark Gothic Version” with different publication dates and same-looking video metadata; do not merge based only on title.
- **Conflicting or unclear titles:** `cambodia-history.html` browser title uses “Khmer Time Archive” while its page is a history hub; `cambodia-flag-3d.html` title is descriptive but h1 is the generic Creative Minds brand; National Museum page has no h1 from the source scan. Report only; no page text changed.
- **Route and link check already performed on the subject collection:** 191 local anchor targets across 20 subject pages; no missing local target files in that set. Seventeen fragment-only warnings resolved to app-managed hashes (era selection, city map, Memory Archive, Angkor engine), not plain `id` targets. This pass did not check external URLs, all media references, the entire 178-page anchor graph, or every React route.
- **Potentially low-discoverability content:** data-registered games/books/worksheets and public science experiences use routes outside the standalone Archive hub; teacher-only, membership-gated and private items require audience gates before inclusion.
- **No files declared orphaned or unused:** this inventory alone does not authorize deleting old templates, duplicate-looking worksheet paths, source assets or alternate pages.

## Unclassified / metadata gaps (intentionally left unknown)

- Most standalone non-Archive HTML pages do not expose a standard metadata record with category, audience, tags, keywords, or relationships.
- Historical people, event-level chronology, uncertain dates, and place/province relationships should be drawn from on-page source material and are not inferred from filenames.
- The media directories contain image/audio/video assets but filenames do not consistently reveal educational subject, rights, caption, or parent route.
- Many test/homework pages are content and activity records but are access-sensitive; their route, public/private twin, scoring/answer data, teacher key and audience must be modeled before being browsable.
- Some game registry destinations are external or access-gated; registry status does not guarantee a route is currently available.

## Phase 1 exit note

This inventory is a discovery artifact; it does not move or alter pages. It covers all 178 public HTML documents plus the existing Archive catalog, the 17-book library catalog, the two game registries, structured JSON feeds, and media folder counts. Individual binary media and every question inside all assessment banks are not each separate archive records; they remain supporting assets or nested course/test data. In Phase 2, assign controlled values and explicit `unknown`/access states before any restructuring.
