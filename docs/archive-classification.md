# Archive Classification — Phase 2

**Status:** Proposed classification only. This document uses `docs/archive-content-inventory.md` as the authoritative discovery record. It does not edit the production catalog, page content, routes, or registries.

## 1. Classification Schema

Proposed record shape (all except `id`, source/route locator, and status may be omitted when irrelevant):

```ts
type ArchiveRecord = {
  id: string;
  title: string;
  primaryCategory: PrimaryCategory | "unclassified";
  subcategory?: string | "unknown";
  contentType: ContentType | "unknown";
  subject?: string | "unknown";
  historicalPeriod?: HistoricalPeriod | "unknown" | "not-applicable";
  location?: string | "unknown" | "not-applicable";
  audience: Audience | "unknown";
  accessLevel: AccessLevel;
  accessMechanisms?: Array<"account" | "assignment" | "teacher-role" | "guest-sample-cap" | "download-restricted" | "unknown">;
  tags?: string[];
  keywords?: string[];
  relatedTopics?: string[];
  relatedPeople?: string[];
  relatedPlaces?: string[];
  relationships?: Relationship[];
  interactivity: "interactive" | "non-interactive" | "mixed" | "unknown";
  sourceRegistry: string;
  route?: string | "unknown";
  media?: string[];
  status: RecordStatus;
  duplicateStatus: DuplicateStatus;
};
```

`description` remains useful user-facing text in the existing index, but is not a replacement for the controlled classification fields. Search text should be derived from title, description, categories, period/place, people, tags and keywords rather than maintained as an unrelated duplicate paragraph.

## 2. Controlled Vocabulary

### Audience (intended learner/reader, not permission)

`student` · `teacher` · `general` · `mixed` · `unknown`. Use `mixed` only when the source genuinely addresses more than one audience. A teacher audience does not prove a teacher-only gate.

### Access level (technical access)

`public` (guest route verified; does not imply downloads are allowed) · `account-gated` · `assignment-gated` · `teacher-only` (verified teacher role gate) · `private` (not eligible for ordinary public discovery; use only with direct evidence) · `restricted` (admin/answer-key/security data) · `access-review-required` (not yet verified). Record overlapping controls separately in `accessMechanisms` (account, assignment, teacher role, guest-sample cap, download restriction). A repository path under `public/` does not itself establish public learning access.

### Primary categories (proposed)

- `History` — Cambodian chronological history, periods, events and research.
- `Heritage & Landmarks` — temples, monuments, museums, archaeological sites and built heritage.
- `Culture & Society` — symbols, language/literature, religion, arts and society where the inventory has real material.
- `Geography` — maps, cities, regions, landscapes and place exploration.
- `Science & Exploration` — science, environment, Earth and astronomy.
- `Learning` — lessons, worksheets, reading skills and non-game practice resources.
- `Games & Activities` — curriculum games, quizzes and activities.
- `Library` — catalogued books and reading items.
- `Teacher Resources` — teacher curriculum/planning tools, separated from student-facing discovery and surfaced only through the existing teacher access model.
- `unclassified` — not enough evidence or not an Archive resource.

`Interactive Experiences` is a cross-cutting browse collection/format, not an exclusive primary subject category: a 3D temple remains `Heritage & Landmarks`, while its format/interactivity identify it as a 3D experience. This avoids losing subject context.

### Content type

Use a small controlled set where supported: `article`, `research`, `timeline`, `landmark`, `map`, `3d-experience`, `lesson`, `worksheet`, `quiz`, `assessment`, `activity`, `game`, `book`, `media`, `teacher-tool`, `collection`, `unknown`. A display label may be title-cased, but stored values should remain stable.

### Other controlled fields

- `historicalPeriod`: `Origins`, `Early Kingdoms`, `Funan`, `Chenla`, `Angkor Era`, `Middle Period`, `Modern Cambodia`, or a source-supported named subperiod such as `1975–1979`; otherwise `unknown` / `not-applicable`. No new dates are introduced here.
- `interactivity`: `interactive`, `non-interactive`, `mixed`, `unknown`.
- `status`: `classified-proposal`, `access-review-required`, `unclassified`, `not-archive`, `coming-soon`, `needs-human-review`.
- `duplicateStatus`: `unique`, `related-content`, `alternate-entry-point`, `possible-duplicate`, `media-edition`, `legacy-candidate`, `requires-human-review`.
- `subcategory` and `subject` use normalized wording (e.g., `Early Kingdoms`, `temple architecture`) but remain `unknown` if source evidence is absent. Do not create empty levels just to fill fields.

## 3. Primary Categories

| Primary category | Supported subcategories in this inventory | Scope notes |
|---|---|---|
| History | Origins & early communities; Early Kingdoms; Angkor Era; Middle Period; Modern Cambodia; Memory & remembrance | Preserve the existing five-era organization. Funan and Chenla are children/topics of Early Kingdoms; `1975–1979` is a source-supported period within Modern Cambodia. |
| Heritage & Landmarks | Temples & archaeological sites; royal/civic landmarks; museums & cultural sites; architecture | Keep places as distinct records and connect them to the history timeline; don’t duplicate them just because the hub/map/timeline link to them. |
| Culture & Society | Symbols & identity; literature; architecture/cultural heritage | Only Cambodia flag and explicit literature/cultural material are currently established at this level; add others only from source pages. |
| Geography | Cambodia maps; cities/urban geography; regions and named places | Province/region values only when supplied by source content. |
| Science & Exploration | Science collection; space & astronomy; Earth/water/ecosystems where pages actually cover these | Keep general science resources distinct from Cambodian history. |
| Learning | Reading; vocabulary; listening; speaking; writing; grammar; lessons and worksheets | Reading, speech, grammar and curriculum units are skill facets; avoid placing every worksheet in History. |
| Games & Activities | Curriculum games; quizzes; arcade/logic games | Keep the learning-game and Brain Lounge registries distinct; this is classification, not a registry merge. |
| Library | Kids readers; phonics readers; graded readers; adult/teacher books | Use the library catalog’s shelf/level as existing metadata. |
| Teacher Resources | Teacher curriculum; planner; classroom tools; assessment/score views | Separate view/permission domain; teacher resources must not become student Archive results. |

## 4. Subcategories

Use the following source-backed subdivisions as the initial controlled values; where a resource does not fit or evidence is absent, use `unknown` rather than force-fitting it.

| Parent category | Initial subcategory values | Evidence/qualification |
|---|---|---|
| History | Origins & early communities; Early Kingdoms; Angkor Era; Middle Period; Modern Cambodia; Memory & remembrance | Mirrors the five timeline chambers and named Memory Archive. Funan and Chenla remain named topics under Early Kingdoms. |
| Heritage & Landmarks | Temples & archaeological sites; Royal & religious heritage; Royal & civic landmarks; Museums & cultural sites | Use inventory classifications; a linked 3D exhibit is format, not a new subject. |
| Culture & Society | Symbols & identity; Literature; Architecture & cultural heritage | Cambodia 3D Flag Showcase is explicitly symbols/identity. Architecture is retained under heritage when that is the source category. |
| Geography | Maps & regions; Cities & urban geography; Named places | Spatial Archive and Phnom Penh City Explorer retain separate data/context. |
| Science & Exploration | Science collection; Space & astronomy | No narrower science topic unless the page itself supplies it. |
| Learning | Reading; Vocabulary; Listening; Speaking; Writing; Grammar; TOEFL practice; Curriculum assessment | Skills derive from source registry/page labels. |
| Games & Activities | Learning games; Arcade games; Quizzes; Practice activities | Two registries stay distinct despite both being interactive. |
| Library | Kids readers; Phonics readers; Graded readers; Fiction; Parents & teachers | Shelf is source metadata; `Parents & teachers` is not a student age-level. |
| Teacher Resources | Teacher curriculum; Planning; Classroom tools; Teacher-scored assessment | Keep outside student-facing discovery unless an explicitly authorized workflow requires it. |

### Existing Archive records — record-level proposal

| ID | Proposed category / subcategory | Type & interactivity | Period / location | Audience | Access / status | Relationship / duplicate disposition |
|---|---|---|---|---|---|---|
| khmer-time-archive | Khmer Time Archive | History / Chronological timeline | timeline / interactive | Origins to contemporary Cambodia / Cambodia | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| origins-deep-time | Origins — Deep Time & Prehistoric Cambodia | History / Origins and early communities | article / non-interactive | Origins / prehistoric Cambodia / Cambodia | Students, General learning | access-review-required — route not in guest-access test; related-content; not a confirmed duplicate |
| origins-data-lab | Origins Data Lab | History / Research and archaeology | research / interactive | Origins / prehistoric Cambodia / Cambodia; Tonlé Sap region | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| before-angkor | Before Angkor — The Early Kingdoms of Cambodia | History / Early Kingdoms | article / non-interactive | Funan and Chenla / Cambodia | Students, General learning | access-review-required — route not in guest-access test; related-content; not a confirmed duplicate |
| angkor-wat | Angkor Wat — 3D Heritage Reconstruction | Heritage & Landmarks / Temples and archaeological sites | landmark / 3d experience / interactive | Angkor era / Angkor, Siem Reap province | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| sambor-prei-kuk | Sambor Prei Kuk — Architectural Lab | Heritage & Landmarks / Temples and archaeological sites | landmark / 3d experience / interactive | Chenla / Early Kingdoms / Sambor Prei Kuk, Kampong Thom province | Students, General learning | access-review-required — route not in guest-access test; related-content; not a confirmed duplicate |
| preah-vihear | Preah Vihear — The Sacred Mountain Journey | Heritage & Landmarks / Temples and archaeological sites | landmark / 3d experience / interactive | Angkor-period heritage / Preah Vihear province; Dângrêk escarpment | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| oudong-lab | Oudong Royal Chedi & Vihara — Architectural Lab | Heritage & Landmarks / Royal and religious heritage | landmark / 3d experience / interactive | Middle Period / Oudong, Kandal province | Students, General learning | access-review-required — route not in guest-access test; related-content; not a confirmed duplicate |
| wat-phnom | Wat Phnom — The Birth of Phnom Penh | Heritage & Landmarks / Temples and archaeological sites | landmark / 3d experience / interactive | Post-Angkor / Phnom Penh history / Phnom Penh | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| royal-palace | Royal Palace & Silver Pagoda | Heritage & Landmarks / Royal and civic landmarks | landmark / 3d experience / interactive | Modern Phnom Penh; palace established in the 19th century / Phnom Penh | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| national-museum | National Museum of Cambodia — Living Digital Museum | Heritage & Landmarks / Museums and cultural sites | landmark / 3d experience / interactive | Contemporary heritage institution / Phnom Penh | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| independence-monument | Independence Monument — Vimean Ekareach | Heritage & Landmarks / Royal and civic landmarks | landmark / 3d experience / interactive | Independence and Modern Cambodia / Phnom Penh | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| memory-archive | Memory Archive — Cambodia 1975–1979 | History / Khmer Rouge period and remembrance | research / interactive | 1975–1979 / Cambodia | Students, General learning | public — guest route verified; sensitive content, not permission-restricted; related-content; not a confirmed duplicate |
| phnom-penh-map | Phnom Penh 3D City Explorer | Geography / Cities and urban geography | map / interactive | Multiple historical periods / Phnom Penh | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| cambodia-map | Cambodia 3D Spatial Archive | Geography / Maps and regions | map / interactive | Deep time to present (map layers) / Cambodia | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| cambodia-flag | Cambodia 3D Flag Showcase | Culture & Society / Symbols and identity | 3d experience / interactive | Contemporary Cambodia / Cambodia | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| science | Science — A World Worth Exploring | Science & Exploration / Science collection | lesson / interactive | not-applicable / Earth and space | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| solar-system | Helios Observatory — Interactive 3D Solar System | Science & Exploration / Space and astronomy | 3d experience / interactive | not-applicable / Solar System | Students, General learning | access-review-required — route not in guest-access test; related-content; not a confirmed duplicate |
| learning-games | Learning Games | Learning / Games and practice | game / interactive | not-applicable / Online | Students | gated/limited guest samples — individual game rules apply; related-content; not a confirmed duplicate |
| brain-lounge | The Brain Lounge | Games & Activities / Games and simulations | game / interactive | not-applicable / Online | Students | gated/limited guest BrickForge sample — individual cartridge rules apply; related-content; not a confirmed duplicate |
| reading-room | Reading Room | Learning / Reading and books | lesson / interactive | not-applicable / Online | Students | access-review-required — app/library permissions need route check; related-content; not a confirmed duplicate |
| khmer-history-hub | Cambodian Heritage Archive Hub | History / Archive overview | article / interactive | not-applicable / Cambodia | Students, General learning | public — guest route verified; related-content; not a confirmed duplicate |
| period-origins | Origins — Deep Time & Early Communities | History / Origins and early communities | timeline / interactive | Origins / prehistoric Cambodia / Cambodia | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-early-kingdoms | Early Kingdoms — Funan & Chenla | History / Early Kingdoms | timeline / interactive | Funan and Chenla / Cambodia | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-funan | Funan — Water & Exchange | History / Early Kingdoms | timeline / interactive | Funan / Cambodia and regional exchange networks | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-chenla | Chenla — Power Moves Inland | History / Early Kingdoms | timeline / interactive | Chenla / Cambodia | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-angkor | Angkor Era — Cities, Temples & Water | History / Angkor Era | timeline / interactive | Angkor era / Angkor region, Siem Reap province | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-middle | Middle Period — Riverine Capitals & Maritime Exchange | History / Post-Angkor / Middle Period | timeline / interactive | Middle Period / Cambodia; Oudong | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |
| period-modern | Modern Cambodia — Protectorate, Independence & Modernism | History / Modern Cambodia | timeline / interactive | Modern Cambodia / Cambodia; Phnom Penh | Students, General learning | public — inherits verified Khmer Time Archive guest route; alternate-entry-point (timeline hash/chamber) |

The guest-access test explicitly exercises 14 Archive subject routes; timeline hash records inherit the verified public access of the tested Khmer Time Archive route. Other catalog routes are not labeled public solely because the catalog is described as a public discovery index; verify route behavior before exposing them. The spatial map, landmark entry points and timeline hashes remain distinct records/paths where inventory supports them.

## 5. Historical Classification

The five existing timeline chambers remain the organizing spine: **Origins → Early Kingdoms → Angkor → Middle Period → Modern Cambodia**. The proposed relationships below reflect current timeline labels, page titles and recorded links only.

| Resource group | Proposed period | Relationships justified by current content | Uncertainty/state |
|---|---|---|---|
| Origins Deep Time, Origins Data Lab | Origins / prehistoric Cambodia | Related to Origins timeline chamber and Cambodia spatial map as recorded in the current catalog. | Avoid inferring a precise date from page title or broader archaeological context; use source page’s own date ranges only. |
| Before Angkor, Funan, Chenla, Sambor Prei Kuk | Early Kingdoms; Funan/Chenla where the page names them | `before-angkor` and period anchor records link to each other; Sambor Prei Kuk links into the Chenla/Early Kingdoms material. | Do not turn uncertainty about political grouping/chronology into a stronger claim than the existing page. |
| Angkor timeline and Angkor Wat / Preah Vihear | Angkor Era / Angkor-period context where source uses it | Angkor Wat connects to Angkor chamber; Preah Vihear connects through the existing heritage/archive links. | Preserve each site’s own nuanced period/source notes. |
| Oudong and Middle Period literature/debate | Middle Period | Oudong lab connects to the Oudong timeline panel and its literature/debate context. | No inferred reign/date beyond on-page labels. |
| Independence Monument, Modern Cambodia | Modern Cambodia / independence where page specifies | Monument and city-map routes link into Modern Cambodia material. | Record exact dates only from source page metadata; do not extrapolate. |
| Memory Archive | 1975–1979 | Separate, source-led resource related to Modern Cambodia timeline and remembrance. | Sensitive content; keep its warning and language/source distinctions intact. |

**Preserve Phase 1 conclusion:** the History hub, timeline, Origins article/lab, and Memory Archive are **related content**, not confirmed duplicates. The hub and timeline are complementary entry points. Period-anchor records are `alternate-entry-point`, not separate historical page copies.

## 6. Heritage & Landmark Classification

| Resource | Subcategory | Location/period supported by inventory | Type / interactivity | Person links supported in current catalog |
|---|---|---|---|---|
| Angkor Wat — 3D Heritage Reconstruction | Temples and archaeological sites | Angkor, Siem Reap province / Angkor era | Landmark / 3D Experience | Suryavarman II |
| Sambor Prei Kuk — Architectural Lab | Temples and archaeological sites | Sambor Prei Kuk, Kampong Thom province / Chenla / Early Kingdoms | Landmark / 3D Experience | unknown / none recorded |
| Preah Vihear — The Sacred Mountain Journey | Temples and archaeological sites | Preah Vihear province; Dângrêk escarpment / Angkor-period heritage | Landmark / 3D Experience | unknown / none recorded |
| Oudong Royal Chedi & Vihara — Architectural Lab | Royal and religious heritage | Oudong, Kandal province / Middle Period | Landmark / 3D Experience | unknown / none recorded |
| Wat Phnom — The Birth of Phnom Penh | Temples and archaeological sites | Phnom Penh / Post-Angkor / Phnom Penh history | Landmark / 3D Experience | Daun Penh |
| Royal Palace & Silver Pagoda | Royal and civic landmarks | Phnom Penh / Modern Phnom Penh; palace established in the 19th century | Landmark / 3D Experience | unknown / none recorded |
| National Museum of Cambodia — Living Digital Museum | Museums and cultural sites | Phnom Penh / Contemporary heritage institution | Landmark / 3D Experience | unknown / none recorded |
| Independence Monument — Vimean Ekareach | Royal and civic landmarks | Phnom Penh / Independence and Modern Cambodia | Landmark / 3D Experience | Vann Molyvann |

Alternate links from the history hub, timeline and Phnom Penh/Cambodia map are retained as **alternate entry points**. Do not collapse the standalone 3D page into the timeline or remove its map link.

## 7. Learning Resources

| Inventory family | Classification | Audience/access proposal | Gaps / caution |
|---|---|---|---|
| 49 `public/biweek-planner/tests/*.html` routes | Learning → assessment/quiz/listening/grammar/reading | Audience `student` or `mixed` based on assignment workflow; access `access-review-required` until each launch path is checked. | These are tests/activities, not public article records; keep scoring/submission gates. |
| 47 `public/biweek-planner/tests/private/*.html` variants | Learning → class assessment | Audience `mixed` (teacher scoring/preview and assigned student workflow); accessLevel `private`; mechanisms `account` + `assignment`; never public Archive content. | Inventory labels these teacher-scored private copies. Inspected sample also has student sign-in/assignment gates. Do not surface or index as public; validate all variants only for future authorized workflows. |
| 26 Reading Future pages across `rfc1/`, `rfc2/`, `rfc3/`, `rfc-change3/` | Learning → reading/vocabulary/grammar/listening/writing; types worksheet/quiz/activity | Audience `student`; access `access-review-required` at route level. | Some pages are gated/secure quizzes and some ordinary homework; do not assign one access value to every path without checking its gate. |
| 6 TOEFL iBT routes | Learning → exam practice, listening/reading/speaking/writing | Audience `student`; access `access-review-required`. `TEMPLATE.html` is an authoring template, not a student record. | Keep each route’s existing exam functions and local media. |
| Kid grade pathways, GEP/ISEC, assignments, reader workbooks in `src/data/*` and app routes | Learning / Teacher Resources split by audience and route gate | Student-facing items are `student`; teacher-book and teacher-key items are `teacher`; access remains `access-review-required` unless a verified gate is established. | The app’s `coreContent` and source registries contain skills, levels, prerequisites and availability; reuse them in later phases rather than duplicating. |
| Standalone student activities (e.g. Ghost Mountain reading/quiz, writing/vocabulary experiences) | Learning or Games & Activities by dominant interaction | Audience `student` where grade-level content states it; access `access-review-required` unless route gate is verified. | A title alone does not establish difficulty or access. |

## 8. Library Classification — 17 Catalog Records

All entries remain in `Library`; the shelf is the proposed subcategory. `subject`/`relatedTopics` use the catalog’s existing `about` text only; exact historical relation is `not-applicable` unless the book itself is about a historical topic. `accessLevel` is `access-review-required` because static PDF placement is not enough to establish intended download permissions.

| Book title | Shelf/subcategory | Existing level | Proposed subject/tags from source catalog | Audience | Relationships/route |
|---|---|---|---|---|---|
| The Brave Tin Soldier | Kids readers | Kid 1 | graded fiction / reading comprehension; vocabulary, comprehension, book report, workbook | student | book PDF `public/library/books/kid-1-the-brave-tin-soldier.pdf`; workbook kid-1-the-brave-tin-soldier |
| Hansel and Gretel | Kids readers | Kid 2 | graded fiction / reading comprehension; comprehension, book report, word search, workbook | student | book PDF `public/library/books/kid-2-hansel-and-gretel.pdf`; workbook kid-2-hansel-and-gretel |
| Jack and the Magic Beans | Kids readers | Kid 3 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-3-jack-and-the-magic-beans.pdf`; workbook kid-3-jack-and-the-magic-beans |
| The Trojan Horse | Kids readers | Kid 4 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-4-the-trojan-horse.pdf`; workbook kid-4-the-trojan-horse |
| Daedalus and Icarus | Kids readers | Kid 5 | graded fiction / reading comprehension; comprehension, book report, word search, workbook | student | book PDF `public/library/books/kid-5-daedalus-and-icarus.pdf`; workbook kid-5-daedalus-and-icarus |
| Heidi | Kids readers | Kid 6 | graded fiction / reading comprehension; comprehension, book report, word search, workbook | student | book PDF `public/library/books/kid-6-heidi.pdf`; workbook kid-6-heidi |
| Gulliver's Travels | Kids readers | Kid 7 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-7-gullivers-travels.pdf`; workbook kid-7-gullivers-travels |
| Beauty and the Beast | Kids readers | Kid 8 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-8-beauty-and-the-beast.pdf`; workbook kid-8-beauty-and-the-beast |
| The Gift of the Magi | Kids readers | Kid 9 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-9-the-gift-of-the-magi.pdf`; workbook kid-9-the-gift-of-the-magi |
| The Last Lesson | Kids readers | Kid 10 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-10-the-last-lesson.pdf`; workbook kid-10-the-last-lesson |
| The Count of Monte Cristo | Kids readers | Kid 11 | graded fiction / reading comprehension; comprehension, book report, workbook | student | book PDF `public/library/books/kid-11-the-count-of-monte-cristo.pdf`; workbook kid-11-the-count-of-monte-cristo |
| Fill-in-the-Blank Stories: Phonics | Phonics readers | Grades K–2 | phonics / word families; book report, phonics, word search, workbook | student | book PDF `public/library/books/fill-in-the-blank-stories-phonics.pdf`; workbook fill-in-the-blank-stories-phonics |
| Fill-in-the-Blank Stories: Word Families | Phonics readers | Grades K–2 | unknown; book report, word search, workbook | student | book PDF `public/library/books/fill-in-the-blank-stories-word-families.pdf`; workbook fill-in-the-blank-stories-word-families |
| Tales from the Arabian Nights | Graded readers | Level 1 · Grade 1 | graded fiction / reading comprehension; book report | student | book PDF `public/library/books/tales-from-the-arabian-nights.pdf`; workbook tales-from-the-arabian-nights |
| How to Talk So Kids Will Listen & Listen So Kids Will Talk | Parents & teachers | Parents & teachers | teaching / family learning | mixed; confirm | book PDF `public/library/books/how-to-talk-so-kids-will-listen.pdf`; workbook how-to-talk-so-kids-will-listen |
| 30 Student Activation Tactics You Need to Know | Parents & teachers | Parents & teachers | teaching / family learning | mixed; confirm | book PDF `public/library/books/30-student-activation-tactics.pdf`; workbook 30-student-activation-tactics |
| Alice's Adventures in Wonderland | Fiction | Upper intermediate | graded fiction / reading comprehension | student | book PDF `public/library/books/alice-in-wonderland.pdf`; workbook not recorded |

No library catalog values are being rewritten in this phase. Author metadata is available in the source catalog; character/person and geographic relationships are not normalized and remain unknown unless explicit catalog material supports them. “Parents & teachers” shelf entries need confirmation before being represented as student reading.

## 9. Games & Activities

### Curriculum learning-game registry (`src/data/learningGames.ts` — 13 records)

| ID | Title | Subject/skill | Audience/level | Type/interactivity | Access/status |
|---|---|---|---|---|---|
| reason-lab | Reason Lab · Critical Thinking Trainer | Reading | student · Grades 5–12 | Game · interactive | gated; learning-game guest preview policy applies |
| cryo-lockdown | Cryo-Vault Lockdown · DNA Bank Escape | Reading | student · Grades 5–10 | Game · interactive | gated; validate account/assignment behavior |
| voice-quest | Talk to me · Speak to Play | Speaking | student · Grades 1–9 | Game · interactive | gated/preview policy; microphone consent and typed/tap fallback |
| word-forge | Word Forge · Prefix & Suffix Workshop | Vocabulary | student · Grades 4–9 | Game · interactive | gated; validate guest sample policy |
| writequest | WriteQuest · Guided Writing Studio | Vocabulary/writing | student · Grades 5–9 | Activity · interactive | access review required; game registry routes to standalone page |
| syntax-clash-pro | Syntax Clash Pro · Grammar Hacker | Grammar | student · Grades 5–12 | Game · interactive | access review required; confirm guest policy |
| tense-master | Tense Master · 12 English Tenses | Grammar | student · Grades 5–12 | Game · interactive | gated/availability unknown for external URL |
| affix-architect | Affix Architect | Vocabulary | student · Grades 4–7 | Game · interactive | gated; guest sample ID is explicitly listed in gameAccess |
| context-clue-sleuth | Context Clue Sleuth | Vocabulary | student · Grades 5–8 | Game · interactive | gated; guest sample ID is explicitly listed in gameAccess |
| main-idea-mission | Main Idea Mission | Reading | student · Grades 6–9 | Game · interactive | gated; access/availability verify from app route |
| verb-relay | Verb Relay | Grammar | student · Grades 4–8 | Game · interactive | gated; access/availability verify from app route |
| sound-match | Sound Match Studio | Early literacy | student · Pre-K to Grade 2 | Game · interactive | gated; guest sample ID is explicitly listed in gameAccess |
| listening-scout | Listening Scout | Listening | student · Grades 5–9 | Game · interactive | gated; access/availability verify from app route |

Guest game access is not simply public/private: the source gate permits limited samples for specific game IDs. Preserve those per-game rules and do not label every game “public.”

### Brain Lounge registry (`src/games/registry.ts` — 6 entries)

| ID | Title | Genre | Audience | Access / guest sample | Status / launch mode and route |
|---|---|---|---|---|---|
| brickforge | BrickForge | Reflex | student/general | account-gated; guest level-1 sample (`guest-sample-cap`) | live · React in-lounge |
| chess3d | Arena Chess 3D | Strategy | student/general | account-gated; guest access per platform policy | live · React in-lounge |
| galica | Galica | Shooter | student/general | account/access verification required | live · standalone `./arcade/galica/index.html` |
| mafia | Mafia Noir | Deduction | student/general | account/access verification required | live · standalone `./mafia.html` |
| word-creator | Word Creator | Word game | student/general | account/access verification required | live · standalone `./arcade/word-creator/index.html` |
| bay-06 | Cartridge Bay 06 | Arcade placeholder | unknown | not available as a live student resource | coming-soon · no launch route |
The two game registries remain distinct. Standalone HTML routes for Galica, Word Creator and Mafia Noir are the registered destinations/alternate entry points, not additional copies of the same game record.

## 10. Interactive Experiences

An experience is tagged via `interactivity=interactive` and a type/format; its primary subject category remains History, Heritage, Geography or Science. The following inventory-backed groups are represented:

- History timeline: 5 chambers and associated map/evidence/debate interfaces (`Timeline`, History).
- Landmark/architecture 3D exhibits: Angkor Wat, Sambor Prei Kuk, Preah Vihear, Oudong, Wat Phnom, Royal Palace, National Museum, Independence Monument (`Landmark` + `3d-experience`; access review is per route).
- Spatial discovery: Cambodia Spatial Archive, Phnom Penh city explorer, Origins archaeological map/lab (`Map` or `Research` + interactive). Map dataset remains source-of-truth for its coordinates/sites; the Archive stores relationships, not a copied geospatial dataset.
- Science: Science collection and Helios Solar System Observatory (`Lesson/collection` and `3d-experience`).
- Learning games and Brain Lounge: see separate registry tables.
- Media: videos/audio are supporting assets unless their parent page/learning context is identified; no standalone “media” records are proposed from file names alone.

### Structured Feeds & Supporting Media

| Source | Proposed classification | Audience / access | Treatment |
|---|---|---|---|
| `public/blog/posts.json` (8 posts) | Article/media; unclassified pending educational curation | General/unknown; external destination, access-review-required | Two similarly titled “The Broken Promises Dark Gothic Version” entries remain requires-human-review. Retain distinct dates/URLs until direct media comparison. |
| `public/news/headlines.json` (30 headlines, 4 queries) | News/media; not history Archive by default | General/unknown; external link review | Includes mixed Cambodia, education, science/environment and unrelated regional topics; curate individually before inclusion. |
| `public/audio/listening/manifest.json` (7 entries / 7 MP3) | Supporting listening media | Student/member context; parent access governs | Preserve manifest-track linkage; not seven independent Archive resources absent parent lesson context. |
| Public video paths (3 MP4, 1 WebM) | Supporting media | Unknown; parent access governs | Map each file to a page, caption, rights and audience before classifying as a record. |
| Images, covers, arcade art, PDFs/media assets | Supporting media | Parent record’s access/rights apply | Not standalone Archive records based on filenames alone. |
| `public/data/mini-mock-bank.json`, test counts/seals, answer material | Assessment support / restricted | Teacher/admin; restricted | Exclude from public Archive discovery; security review is required before any future index. |

## 11. Audience & Access Classification

| Inventory family | Audience | Access level proposal | Evidence / status |
|---|---|---|---|
| 14 subject routes in `publicKhmerArchiveAccess.test.ts` (hub, timeline, Origins Data Lab, major exhibits/maps, Memory Archive, Science) | mixed/general-student where page is educational | public | Existing tests verify guest navigation without sign-in for these listed routes. Content sensitivity (Memory Archive) is not an access permission. |
| Other subject pages not in that explicit guest test (Before Angkor, Origins Deep Time, Sambor Prei Kuk, Oudong, Solar System, Math) | based on page; Math is unclassified | access-review-required | Do not infer from being in `public/`; direct routes and gate code need explicit audit before student indexing. |
| World Class 1 Teacher Book, 14 HTML pages | teacher | teacher-only | Inventory includes `teacher-gate.js`; all 14 route files reference the gate. |
| Bi-weekly planner page and teacher tools | teacher | teacher-only / restricted by teacher gate | Planner `teacher-gate.js` and role checks exist; keep out of student Archive results. |
| 47 `/biweek-planner/tests/private/` copies | mixed: teacher-scored/preview and assigned student workflow | accessLevel `private`; mechanisms `account` + `assignment`; never public Archive content | Inventory marks these teacher-scored/private; inspected page requires student sign-in and teacher-shared assignment, with teacher preview mode. Preserve both the private designation and gates. |
| 49 `/biweek-planner/tests/` test pages | student / mixed | access-review-required | Individual route behavior varies; do not assume all tests are public practice or all are private. |
| 14 GEP World Class 1 pages | teacher | teacher-only | Each page loads the teacher gate. |
| Learning games | student | account-gated, with specified limited guest samples | `src/lib/gameAccess.ts` explicitly defines sample game IDs and limits. External route availability remains unknown. |
| Brain Lounge | student/member | account-gated, with BrickForge limited guest sample | `gameAccess.ts` defines a one-level guest sample for BrickForge; other registered games require account/gate evaluation. |
| 17 book PDFs/library page | student or teacher according to shelf | access-review-required | Catalog has rights and route metadata, but access/download policy must be validated per view and copy type. |
| TOEFL iBT, Reading Future/RFC activities and secured quizzes | student | access-review-required per route | Mix of practice, homework and secured quizzes. Existing access must be retained. |
| Teacher Command Center/admin and answer-seal/answer-key material | teacher/admin or restricted | restricted / teacher-only | Keep out of student Archive navigation; exact gate and file exposure require security review before cataloging. |
| Blog/news feeds and general media | general or unknown | access-review-required for external links | Public feed data does not prove accuracy, licensing, educational curation, or route reliability. |

## 12. Related Content Relationships

Use typed relationships as *edges*, independent of category and duplicate status:

| Relationship | Use when | Inventory-backed example |
|---|---|---|
| `relatedTo` | topical connection already represented in the Archive catalog or page links | History hub ↔ time archive; Memory Archive ↔ Modern Cambodia. |
| `locatedAt` | resource is explicitly situated at a named location | Wat Phnom ↔ Phnom Penh; Sambor Prei Kuk ↔ Kampong Thom; Oudong ↔ Kandal/Oudong. |
| `partOfPeriod` | page/timeline explicitly places a place/resource in an era | Sambor Prei Kuk ↔ Chenla/Early Kingdoms; Oudong ↔ Middle Period; Independence Monument ↔ Modern Cambodia. |
| `aboutPerson` | current catalog or source explicitly records a named person relation | Existing metadata lists Daun Penh, Suryavarman II and Vann Molyvann on relevant records. Do not infer additional people. |
| `aboutPlace` | item’s recorded related-place list identifies the place | Angkor Wat ↔ Angkor/Siem Reap; Cambodia map ↔ Cambodia/Tonlé Sap/Phnom Penh. |
| `supportsTopic` | a learning resource’s existing description/skill is a fit for a topic | Listening Scout supports listening/fair-test reasoning; a book/workbook supports reading/comprehension where its catalog says so. |
| `learningResourceFor` | lesson/activity/game explicitly teaches a subject or skill | Source registry skills (Reading, Vocabulary, Grammar, Listening, Speaking) may populate; no inferred history link for general English games. |
| `interactiveVersionOf` | a standalone interactive experience is the deeper exploration of an already-listed topic/place | Standalone landmark reconstruction ↔ associated timeline/map place entry, where current links support it. |

The current `relatedContent` IDs are retained as a provisional source. Do not infer reciprocal edges automatically; relationships may be one-way in current authored navigation.

## 13. Possible Duplicates / Human Review

| Case | Proposed disposition | Reason |
|---|---|---|
| Cambodia History hub vs Khmer Time Archive | `related-content` + `alternate-entry-point` | Hub curates routes and landmark entry points; timeline provides chronological chambers. Different functions. |
| Origins Deep Time vs Origins chamber vs Origins Data Lab | `related-content` | Overview, timeline chamber and research/map lab are different representations. No exact duplicate established. |
| Modern Cambodia timeline vs Memory Archive | `related-content` | Broad timeline versus focused source-led 1975–1979 archive. |
| Repeated landmark links from hub, timeline and spatial map | `alternate-entry-point` | Navigation duplication is useful. Preserve all existing routes and map jumps. |
| Eight external blog posts: “The Broken Promises Dark Gothic Version” appears twice on different dates | `requires-human-review` / possible `media-edition` | Inventory title/date metadata only; compare actual linked media before deciding if repost/version or duplicate. Do not merge or delete. |
| 47 teacher-scored private test copies and similarly named student test pages | `possible-duplicate` / alternate assignment route; review each pair | Private copies have teacher scoring and account/assignment mechanisms. They are not public student Archive records and are not automatically identical duplicates. Compare payload, scoring and gates before any later review. |
| `public/data/archive-catalog.json` period-anchor records | `alternate-entry-point` | Same timeline HTML route with distinct hash/chamber target; distinct discovery record, not duplicate content. |

No item in these cases is authorized for deletion, renaming, or merging in Phase 2.

## 14. Unclassified Resources

- `public/subjects/math.html`: inventory describes honest placeholder cards; assign `unclassified`, `status=not-archive` until real populated learning content exists.
- `public/biweek-planner/tests/_template.html`: authoring template, not a student learning resource; `not-archive`/internal template.
- `public/toefl-ibt/TEMPLATE.html`: authoring template; `not-archive`/internal template.
- `public/teacher-command-center.html`, `public/studio/index.html`, `public/hologram-navigation.html`: navigation/teacher operational surfaces; not student Archive records. Keep role restrictions.
- General news headlines, blog posts beyond the two review items, and current event items: `unclassified` for this Archive until curated for educational relevance and external link reliability.
- Image/cover/illustration assets: `supporting-media`, not standalone records; parent page, caption/alt text, rights and context are required.
- Audio assets outside the 7-item listening manifest, plus video files in general asset folders: `supporting-media` / subject and parent route `unknown` until mapped.
- `public/data/mini-mock-bank.json`, test counts, answer seals and secure answer data: assessment-support/teacher/admin content; not a public Archive record. Answer/seal material is `restricted` pending security review.
- Any resource route whose audience/gate is not explicitly covered above: `access-review-required`, not public by default.

## 15. Metadata Gaps

- Current 29 Archive entries have useful titles/descriptions/category/type/routes/relationships, but provenance/source citations, normalized audience/access values and a status/duplicate disposition field are not consistently present in the production catalog.
- Some titles overstate or differ from in-page names; verify with owners before any title cleanup. The National Museum page has a document title but the inventory’s heading scan found no h1.
- Location fields are inconsistent in granularity (city, province, region or country); no canonical place registry/IDs exist in the current Archive index.
- Dates/period precision differs by resource; preserve `unknown` where a date is not explicitly documented and retain evidence/uncertainty language on-page.
- Relationship types are not explicit in the JSON: `relatedContent` IDs do not distinguish `locatedAt`, `partOfPeriod`, etc. Add typed edges only in a later approved data-model phase.
- Library author/about/rights/shelf/level data exist, but subject/related people/places and access policy are not normalized. The two Parents & teachers shelf books need an audience decision; one record has blank author metadata and its rights/source requires confirmation.
- Game registries contain levels/skills/durations/status, but access varies by game and guest sample; external game URL availability is not represented uniformly.
- News/blog feeds have incomplete snippets/tags/titles; media assets generally lack consistent parent-page and rights metadata.
- 178 HTML routes were inventoried; archive candidate disposition is grouped by route family in `docs/archive-content-inventory.md`. Individual question items, binary media and some app-generated resources are not separate Archive records; their collection classification is listed above.

## 16. Recommended Phase 3 Inputs

Phase 3 should use this classification to run a targeted duplicate/orphan/link audit, not delete candidates. First compare (a) each of the two “Broken Promises” linked videos, (b) the public and private test page pairs including gate/payload differences, and (c) any older/legacy candidate only after direct route references are checked. Preserve the Archive hub/timeline, Origins variants, Memory Archive, and landmark alternate entry points. Add a route-aware link report and test static/internal hashes plus JavaScript-managed deep links. Review access controls for each candidate before adding it to a student-facing surface.

## Phase 2 Validation / Exit

- **Inventory coverage:** every Phase 1 collection has a proposed category/type/audience/access or an explicit `unclassified`/`access-review-required` disposition. Record-level classifications are included for 29 current Archive entries, 17 books, 13 curriculum games and 6 arcade entries; all 178 HTML routes are mapped by route families/explicit page tables in the Phase 1 inventory and the grouped dispositions above.
- **Access:** guest-verified subject routes are marked public; gated games/tests, teacher-only World Class 1 and restricted assessment/answer material are separated. Unchecked routes are explicitly marked access-review-required.
- **Duplicates:** no related content is mislabeled as duplicate; the external blog pair remains `requires-human-review`.
- **Content integrity:** no historical statements have been rewritten or invented; unknown values remain unknown.
- **Change boundary:** this is classification documentation only. Production pages, routes, catalog JSON, registries and files remain unchanged.
- **Tests:** existing Archive/resource/access tests should be run before phase exit; classification does not modify runtime code.
