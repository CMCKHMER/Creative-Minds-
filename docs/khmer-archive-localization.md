# Khmer Archive Localization

**Status:** Partial Khmer draft switch enabled across all 17 linked archive routes. English remains the default. Khmer copy is provisional and requires native-speaker proofreading; many accessibility labels and runtime-generated strings remain English.

## User-facing behavior

A floating language selector is injected by `public/subjects/archive-language-toggle.js` on every route in `public/data/khmer-archive-translations.json`. It offers English and Khmer draft mode, persists the selection in `localStorage` (`cm-archive-language`), and defaults to English. The panel starts hidden so it does not obstruct the archive; a small `Lang` / `ភាសា` launcher opens it. The panel can also be collapsed with its close button, and the visibility preference persists in `cm-archive-language-panel-hidden`. English text is restored when switching back. Existing Preah Vihear, Royal Palace, and Memory Archive language controls are synchronized with the collection selector where present.

The selector always discloses that Khmer is draft copy and coverage is incomplete. In Khmer mode, exact English text nodes and accessibility attributes that have matching catalog entries are translated; unknown/uncovered text remains in English. A mutation observer applies known pairs to dynamically inserted text and watched attributes, but it cannot translate uncataloged phrases. The site must not imply that Khmer mode is complete or reviewed.

The selector is not an external translation service. The local JSON catalog is the source of translation pairs.

## Catalog and coverage

The catalog covers 17 linked archive routes and currently contains 1,525 route-specific pairs plus 30 shared phrases. Entries cover the 1,428 unique static body-text fragments found in the current HTML pages. Fourteen routes are marked `partial-draft`; Preah Vihear, Royal Palace, and Memory Archive remain `existing-partial` because they already had route-specific bilingual systems.

Known gaps include unpaired `aria-label`, `title`, `alt`, `placeholder`, and form-value text; runtime-generated record content, captions, chart readouts, menu/dialog/error states, and embedded experiences may remain English. Khmer copy has not been approved by a native speaker. The inline disclosure and per-entry `draft` / `existing-draft` / `source-khmer` statuses are intentional.

`translationPolicy.partialCoverageAllowed` and `translationPolicy.draftDisclosureRequired` record the explicit decision to enable a clearly disclosed partial option. `completeCoverageRequiredBeforeEnablingLanguageControl` is false for this draft rollout; do not interpret that as complete coverage or production approval.

## Validation

`src/archive/khmerTranslations.test.ts` checks that all 17 manifest routes map to local files and load the shared switch script, that every unique static body-text fragment has a catalog pair, that draft disclosure and proofreading safeguards remain, and that the runtime switch applies/restores known catalog pairs while leaving unknown text visibly untranslated.

## Follow-up

1. Have a native Khmer speaker proofread all route-specific and shared pairs, including retained existing Khmer strings.
2. Audit and translate accessibility attributes and all remaining dynamic/runtime content; add explicit catalog tests for each category.
3. Test language persistence, native page-control synchronization, keyboard access, mobile layouts, and representative routes with the full runtime loaded.
4. Only call the option complete or remove the draft disclosure after the full route coverage and proofreading review are finished.
