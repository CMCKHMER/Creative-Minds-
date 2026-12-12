# Khmer Archive Localization Catalog

**Status:** Draft catalog / incomplete coverage. No page-wide language switch is enabled yet.

## Goal and default behavior

This catalog is the local source for a future English/Khmer language option across the 17 linked Khmer-history and archive routes listed in `public/data/khmer-archive-translations.json`. English remains the default. Khmer entries are provisional drafts and must be reviewed by a native Khmer speaker before production wording is treated as approved.

The catalog is local JSON; it does not call an external translation service. Page content, access rules, and routes remain independent of language choice.

## Why the control is not enabled yet

A collection-level switch must translate static HTML, accessible labels and titles, JavaScript-generated captions/readouts/dialogs, and embedded experiences—not only page headings. The existing Khmer Time Archive `EN + ខ្មែរ` controls currently change vocabulary-card content only. Preah Vihear, Royal Palace, and Memory Archive have partial bilingual systems, but their coverage is not complete across every visible string. Enabling a collection-wide control now would leave untranslated English text and misrepresent coverage.

`translationPolicy.completeCoverageRequiredBeforeEnablingLanguageControl` is therefore `true`. Keep the selector hidden/disabled until all user-visible strings and dynamic outputs in the 17 routes have Khmer drafts, and the coverage test passes. Existing page-specific language controls should be consolidated or coordinated at that point so language state is consistent across routes.

## Catalog structure

- `schemaVersion`: format version.
- `sourceOfTruth`: canonical Archive record catalog.
- `defaultLanguage`, `availableLanguages`, and `languages`: language identifiers and labels (`km` is the BCP-47-compatible base language code for Khmer).
- `translationPolicy`: draft/proofreading and control-release safeguards.
- `pages`: canonical Archive record ID, unchanged route, bilingual title, and explicit coverage/review state for each route.
- `phrases`: shared interface text keyed by stable identifiers; each entry has English, Khmer, and `draft` status.
- `notice`: user-facing disclosure that Khmer wording is provisional.

## Route coverage manifest

The manifest includes Khmer Time Archive, Cambodia Archive hub, Origins and Origins Data Lab, Before Angkor, Angkor Wat, Sambor Prei Kuk, Preah Vihear, Oudong, Wat Phnom, Royal Palace, National Museum, Independence Monument, Memory Archive, Phnom Penh map, Cambodia map, and Cambodia Flag. Timeline period records use the existing Khmer Time Archive route and are not duplicated as separate pages.

Three routes have pre-existing partial Khmer systems (`preah-vihear-3d.html`, `royal-palace-3d.html`, and `memory-archive-1975-1979.html`); they remain explicitly partial, not complete. The catalog currently contains 1,525 route-specific English/Khmer pairs and 30 shared interface phrases. It includes draft coverage for all 1,428 unique static body-text fragments found across the 17 HTML pages (443 on Khmer Time Archive alone); the three pages with pre-existing bilingual systems also retain those source Khmer strings and now include additional catalog pairs. Fourteen routes are marked `partial-draft` and Preah Vihear, Royal Palace, and Memory Archive remain `existing-partial`. These counts do not mean the pages are ready: accessibility attributes (including labels, alt text, titles, and placeholders), JavaScript-generated/runtime text, dynamic records, and embedded interactions remain unaudited or incomplete. All 17 routes therefore remain incomplete, and no collection-wide language control is enabled.

## Validation

`src/archive/khmerTranslations.test.ts` checks that all 17 manifest routes correspond to Archive records and local files, that every unique static body-text fragment (over two characters) in those HTML pages has a catalog pair, that English/Khmer phrase pairs and proofreading disclosure remain, and that the incomplete catalog cannot be used to enable a switch prematurely. This body-text test does not audit accessibility attributes or JavaScript-generated content.

## Completion checklist

1. Audit and translate accessibility attributes (labels, alt text, titles, placeholders, and other assistive text) on each manifest route; static body-text fragments are cataloged and tested.
2. Translate strings generated in JavaScript data tables, menus, hotspots, modal/dialog content, status messages, chart readouts, and error/fallback states.
3. Coordinate language state for existing bilingual pages and preserve their existing interactions and access gates.
4. Add a collection-wide selector with English as the default and Khmer as an explicit option; persist the user's choice without changing any URL or access behavior.
5. Audit the DOM in both languages for untranslated English user-facing strings; preserve names, dates, citations, source quotations, and technical identifiers where translation would damage meaning.
6. Obtain native-speaker proofreading before changing draft status to reviewed.
7. Enable the selector only after complete route coverage and regression tests pass.
