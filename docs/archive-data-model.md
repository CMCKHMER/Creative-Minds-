# Archive Data Model — Phase 4

**Status:** canonical data-model and central-index foundation implemented. This is not an Archive UI redesign. The existing catalog remains the content source; the index layer normalizes it, adds audited access/discovery policy, and exposes fail-closed data selectors.

## 1. Architecture

The canonical flow is:

```text
Existing Archive resource
  → existing route
  → public/data/archive-catalog.json (canonical metadata + policy fields)
  → src/archive/index.ts (typed normalized ArchiveRecord view)
  → access/discovery selector
  → eligible public Archive records
```

- `public/data/archive-catalog.json` remains the stable content/route source used by the existing static Knowledge Explorer. Schema version 2 adds canonical category/type/audience values, provenance, access, discovery, review, duplicate, and record status fields. Existing display fields remain as compatibility fields; they are not copied into new resource directories.
- `src/archive/model.ts` defines the structurally enforced TypeScript record, controlled vocabularies, provenance and relationship contracts.
- `src/archive/index.ts` adapts the existing catalog into the canonical typed form; it does not duplicate resource pages or operational registry payloads.
- `src/archive/validation.ts` validates the contract and centralizes the fail-closed eligibility predicate.
- The legacy Explorer keeps its current layout and controls. Its loader now requires schema version 2 and explicitly selects only eligible records. This is a data-safety gate, not a redesign.
- Existing `public/library/catalog.json`, `src/data/learningGames.ts`, and `src/games/registry.ts` remain operational sources. The Archive collection records point to those registries through provenance references; no registry migration occurs.

The six `ARCH-DEC-001` routes are excluded from the existing public Explorer until route access is verified. This is the only intentional user-visible behavior change; no layout, route, navigation, search, or filter design changed.

## 2. Canonical Archive Record

The primary interface is `ArchiveRecord` in `src/archive/model.ts`:

```ts
interface ArchiveRecord {
  id: string;
  title: string;
  description: string;
  route: string;
  primaryCategory: ArchivePrimaryCategory;
  contentType: ArchiveContentType;
  audience: ArchiveAudience;
  accessLevel: ArchiveAccessLevel;
  discoveryState: ArchiveDiscoveryState;
  reviewState: ArchiveReviewState;
  relationships: ArchiveRelationship[];
  provenance: ArchiveProvenance;
  status: ArchiveRecordStatus;
  duplicateStatus: ArchiveDuplicateStatus;
  // supported descriptive fields are optional
  subcategory?: string | 'unknown' | 'not-applicable';
  subject?: string | 'unknown' | 'not-applicable';
  historicalPeriod?: ArchiveHistoricalPeriod;
  location?: string | 'unknown' | 'not-applicable';
  accessMechanisms?: ArchiveAccessMechanism[];
  tags?: string[];
  keywords?: string[];
  relatedTopics?: string[];
  relatedPeople?: string[];
  relatedPlaces?: string[];
  interactivity?: 'interactive' | 'non-interactive' | 'mixed' | 'unknown';
  media?: string[];
}
```

Routes remain references to existing locations. Unknown values are state tokens, not user-facing placeholder copy.

## 3. Required Fields

Required structural fields are `id`, `title`, `description`, `route`, `primaryCategory`, `contentType`, `audience`, `accessLevel`, `discoveryState`, `reviewState`, `relationships`, `provenance`, `status`, and `duplicateStatus`. Required fields are structurally enforced by TypeScript and checked by `validateArchiveIndex`.

Every record has explicit audience, access and discovery states. Missing values are not converted to public, student, or another guessed value.

## 4. Optional Fields

`subcategory`, `subject`, `historicalPeriod`, `location`, access mechanisms, tags, keywords, related topics/people/places, interactivity, and media are optional. Missing source facts stay omitted or are represented with `unknown` / `not-applicable` where the model requires an explicit state. Descriptions and source data are not rewritten to fill gaps.

## 5. Controlled Vocabulary

Primary categories: `History`, `Heritage & Landmarks`, `Culture & Society`, `Geography`, `Science & Exploration`, `Learning`, `Games & Activities`, `Library`, `Teacher Resources`, `unclassified`.

Content types: `article`, `research`, `timeline`, `landmark`, `map`, `3d-experience`, `lesson`, `worksheet`, `quiz`, `assessment`, `activity`, `game`, `book`, `media`, `teacher-tool`, `collection`, `unknown`.

Historical periods follow Phase 2 and the audit: Origins, Early Kingdoms, Funan, Chenla, Angkor Era, Middle Period, Modern Cambodia, Post-Angkor, `1975–1979`, `multi-period`, `unknown`, or `not-applicable`. Only mappings documented by Phase 2/3 are normalized. The original public catalog fields remain intact for the current display layer.

## 6. Audience Model

Audience is separate from permission: `student`, `teacher`, `general`, `mixed`, or `unknown`. The current catalog's `Students` + `General learning` pair maps to `mixed`; `Students` alone maps to `student`. A teacher audience does not itself set a teacher-only access state, and a student audience does not imply public access.

## 7. Access Model

Access values are `public`, `gated`, `private`, `teacher-only`, `restricted`, `access-review-required`, and `unknown`. Mechanisms are independently represented as `account`, `assignment`, `teacher-role`, `guest-sample-cap`, `download-restricted`, and `unknown`.

- The six unverified routes in `ARCH-DEC-001` are `access-review-required` with `discoveryState: review-required`.
- Learning Games and Brain Lounge collection records use `gated` and explicitly retain `account` plus `guest-sample-cap`; discovery does not bypass the existing platform gate or sample limits.
- Other Archive entries use `public` only where Phase 2 route evidence or its stated timeline inheritance supports that disposition.
- No teacher-book pages, private teacher-scored tests, member mini-mock bank, answer seals, or individual book PDFs were added as records.

## 8. Discovery Model

`discoveryState` is one of `public`, `excluded`, or `review-required`. Presence in the canonical index does not imply eligibility.

`isPubliclyDiscoverable()` and `getPublicArchiveRecords()` require an explicit public discovery state, nonempty structural identity/route, a known `public` or `gated` access state, a non-access-review review state, and an explicit gate mechanism for gated resources. Missing or unknown access, private/teacher-only/restricted access, and review-required access fail closed. For gated resources, the selector exposes only the existing route; it does not authorize entry.

Current index counts: **29 represented; 23 eligible for public discovery; 6 review-required and not discoverable; 0 explicitly excluded.**

## 9. Review States

`reviewState` is `complete`, `human-review-required`, or `access-review-required`. A human-review state for a naming or possible-duplicate issue is not silently treated as an access grant. Access uncertainty is represented in both `accessLevel` and discovery state and cannot pass the selector.

Decision IDs are attached as provenance where applicable: `ARCH-DEC-001`, `ARCH-DEC-005`, `ARCH-DEC-009`, and `ARCH-DEC-012`. Other open decision-gate items remain documented in `docs/archive-decision-gate.md`; records outside this 29-entry Archive catalog were not automatically ingested.

## 10. Relationships

`ArchiveRelationship` supports `relatedTo`, `locatedAt`, `partOfPeriod`, `aboutPerson`, `aboutPlace`, `supportsTopic`, `learningResourceFor`, and `interactiveVersionOf`. Edges point to stable Archive IDs when available; label-based edges are used for authored place/person/topic names without a corresponding Archive record. Each edge includes evidence provenance.

- Existing `relatedContent` IDs become `relatedTo` edges, except period/resource pairings directly identified by the Phase 2 classification, which use `partOfPeriod` or `interactiveVersionOf` where appropriate.
- Existing `relatedPlaces`, `relatedPeople`, and `relatedTopics` become label edges of `aboutPlace`, `aboutPerson`, and `supportsTopic` respectively.
- The validator checks recognized types, evidence, target existence, and unintended self-links.
- `getRelatedArchiveRecords(id)` returns only publicly eligible target records and returns an empty list for a non-public source. No related-content UI was built.

Relationships remain separate from duplicate status. The History hub, timeline, Origins views, Memory Archive, maps, and landmarks remain distinct. All three Early Kingdoms records remain separate and retain the shared `#early` route.

## 11. Source Registries

Each record's provenance names `public/data/archive-catalog.json` and its source record ID. `sourceReferences` preserves relevant operational sources: the Reading Room points to `public/library/catalog.json`, Learning Games to `src/data/learningGames.ts`, and Brain Lounge to `src/games/registry.ts`.

The catalog indexes the existing 29 Archive records; it does not copy 17 books or 19 individual game entries into a second operational registry. The two game registries remain separate. The two Broken Promises posts and other external blog feed entries remain outside the Archive index pending the decisions in `ARCH-DEC-010`, `ARCH-DEC-014`, and `ARCH-DEC-015`.

## 12. Public Discovery Rules

1. A record must explicitly say `discoveryState: public`.
2. Access must be known as `public` or `gated`; gated records must declare an account/assignment/teacher-role mechanism.
3. `access-review-required`, `unknown`, `private`, `teacher-only`, and `restricted` never pass.
4. Review-required access never passes, even if a contradictory public state is present.
5. A selector does not change resource permissions, expose private payloads, or bypass route gates.
6. The browser Explorer also fails closed if the catalog schema version is not 2 or the item's eligibility fields are absent.
7. Private test pages, teacher answers, mini-mock data, and unapproved library PDFs are absent from the index; the Reading Room collection item remains review-required and excluded.

## 13. Decision-Gate Enforcement

- `ARCH-DEC-001`: six route records are indexed for traceability but marked access-review-required and removed from public Explorer results.
- `ARCH-DEC-002–004`: teacher pages, private tests, and mini-mock content are not indexed; tests assert they remain absent.
- `ARCH-DEC-005–007`: the Reading Room record is review-required; no individual book is treated as approved for Archive discovery.
- `ARCH-DEC-009`: Early Kingdoms trio remains separate and coexists as possible duplicates.
- `ARCH-DEC-010`: both blog posts remain outside the index; no canonical post is selected.
- `ARCH-DEC-011`: student/private variants remain distinct; private routes are absent.
- `ARCH-DEC-012`: hub/title uncertainty is retained as human review; route and record remain.
- `ARCH-DEC-013–017`: names, dormant feed, external links, metadata and supporting media remain unresolved without destructive action.

The legacy Explorer eligibility filter is retained as a narrow safety enforcement, but the production hub page does not load the Explorer runtime or stylesheet. Keeping the selector does not add Archive UI or alter existing route gates; any future UI use remains out of scope pending approval.

## 14. Validation

`validateArchiveIndex()` checks required structure, unique IDs, controlled category/type/audience/access/discovery/review/status/duplicate values, mechanisms, local route form, relationship type/evidence/targets, provenance, self-links, and the rule that review-required/unknown/private states cannot be public. The focused route test resolves all 29 local targets, including the root SPA anchors. Existing authored timeline fragments are kept and checked against the timeline route.

## 15. Testing

`src/archive/archiveIndex.test.ts` covers the canonical 29 entries, unique IDs, source provenance, controlled states, local routes, relationship integrity, related lookup filtering, access fail-closed behavior, all six ARCH-DEC-001 exclusions, forbidden private/teacher material, gated game collection states, possible duplicate coexistence, and alternate entry points.

`src/tests/archiveExplorer.test.ts` verifies catalog route and relation integrity, protected-content exclusions, and the legacy runtime's fail-closed selector against an isolated test fixture. It also asserts that the production hub remains detached from the reverted Explorer UI; it does not add or validate a production search/filter interface.

## 16. Known Unresolved Decisions

No owner decision is needed to retain the safe data model. Still open: route/access verification for the six ARCH-DEC-001 resources; teacher-book static-source policy; private-test payload expectations; member mini-mock entitlement; library download/rights/audience policy; Tense Master and Blogger/YouTube destination checks; the two-blog canonical/repost question; Early Kingdoms shared-target UX; hub and WriteQuest/WriteCraft names; dormant blog-feed retention; and metadata/supporting-media normalization. See `docs/archive-decision-gate.md` for the full register and safe defaults.

## 17. Phase 5 Readiness

Phase 5 may build on `ARCHIVE_INDEX`, `getPublicArchiveRecords()`, `getRelatedArchiveRecords()`, and the validation contract only after explicit approval. A future UI should consume the selector rather than the raw index, preserve all gates, and avoid adding the six review-required records or unapproved library/blog entries. Phase 4 does not add a new Archive UI, implement new search/filter behavior, redesign navigation, migrate registries, or move/rename/delete resources.
