import {
  ARCHIVE_CONTENT_TYPES,
  ARCHIVE_PRIMARY_CATEGORIES,
  type ArchiveAccessLevel,
  type ArchiveAccessMechanism,
  type ArchiveAudience,
  type ArchiveDiscoveryState,
  type ArchiveInteractivity,
  type ArchiveRecord,
  type ArchiveRecordStatus,
  type ArchiveRelationshipType,
  type ArchiveRelationshipEvidence,
  type ArchiveReviewState,
  type ArchiveDuplicateStatus,
} from './model';

const ACCESS_LEVELS: ArchiveAccessLevel[] = [
  'public', 'gated', 'private', 'teacher-only', 'restricted', 'access-review-required', 'unknown',
];
const ACCESS_MECHANISMS: ArchiveAccessMechanism[] = [
  'account', 'assignment', 'teacher-role', 'guest-sample-cap', 'download-restricted', 'unknown',
];
const AUDIENCES: ArchiveAudience[] = ['student', 'teacher', 'general', 'mixed', 'unknown'];
const DISCOVERY_STATES: ArchiveDiscoveryState[] = ['public', 'excluded', 'review-required'];
const REVIEW_STATES: ArchiveReviewState[] = ['complete', 'human-review-required', 'access-review-required'];
const INTERACTIVITY: ArchiveInteractivity[] = ['interactive', 'non-interactive', 'mixed', 'unknown'];
const RECORD_STATUSES: ArchiveRecordStatus[] = ['classified-proposal', 'unclassified', 'not-archive', 'coming-soon', 'needs-human-review'];
const DUPLICATE_STATUSES: ArchiveDuplicateStatus[] = [
  'unique', 'related-content', 'alternate-entry-point', 'possible-duplicate', 'media-edition', 'legacy-candidate', 'requires-human-review',
];
const RELATIONSHIP_TYPES: ArchiveRelationshipType[] = [
  'relatedTo', 'locatedAt', 'partOfPeriod', 'aboutPerson', 'aboutPlace', 'supportsTopic', 'learningResourceFor', 'interactiveVersionOf',
];
const RELATIONSHIP_EVIDENCE: ArchiveRelationshipEvidence[] = [
  'catalog-relatedContent', 'catalog-relatedTopics', 'catalog-relatedPlaces', 'catalog-relatedPeople', 'inventory-classification',
];
const PUBLIC_ACCESS_LEVELS = new Set<ArchiveAccessLevel>(['public', 'gated']);
const GATE_MECHANISMS = new Set<ArchiveAccessMechanism>(['account', 'assignment', 'teacher-role']);
const HISTORICAL_PERIODS = [
  'Origins', 'Early Kingdoms', 'Funan', 'Chenla', 'Angkor Era', 'Middle Period', 'Modern Cambodia',
  'Post-Angkor', '1975–1979', 'multi-period', 'unknown', 'not-applicable',
] as const;

export function isPubliclyDiscoverable(record: Partial<ArchiveRecord> | null | undefined): record is ArchiveRecord {
  if (!record || record.discoveryState !== 'public' || !DISCOVERY_STATES.includes(record.discoveryState)) return false;
  if (!record.id?.trim() || !record.title?.trim() || !record.route?.trim()) return false;
  if (!record.accessLevel || !ACCESS_LEVELS.includes(record.accessLevel) || !PUBLIC_ACCESS_LEVELS.has(record.accessLevel)) return false;
  if (!record.reviewState || !REVIEW_STATES.includes(record.reviewState)) return false;
  if (record.accessLevel === 'gated' && !(record.accessMechanisms ?? []).some((mechanism) => GATE_MECHANISMS.has(mechanism))) return false;
  if (record.reviewState === 'access-review-required') return false;
  return true;
}

/** Returns all structural/data-contract problems; it never repairs or guesses. */
export function validateArchiveIndex(records: readonly ArchiveRecord[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();

  for (const record of records) {
    if (!record || typeof record !== 'object') {
      errors.push('Archive index contains a non-object record.');
      continue;
    }
    const prefix = record.id ? `Archive record "${record.id}"` : 'Archive record';
    if (!record.id?.trim()) errors.push(`${prefix}: id is required.`);
    else if (ids.has(record.id)) errors.push(`${prefix}: duplicate id.`);
    else ids.add(record.id);
    if (!record.title?.trim()) errors.push(`${prefix}: title is required.`);
    if (!record.description?.trim()) errors.push(`${prefix}: description is required.`);
    if (!isLocalArchiveRoute(record.route)) errors.push(`${prefix}: route must be a relative local route.`);
    if (!ARCHIVE_PRIMARY_CATEGORIES.includes(record.primaryCategory)) errors.push(`${prefix}: unrecognized primaryCategory.`);
    if (!ARCHIVE_CONTENT_TYPES.includes(record.contentType)) errors.push(`${prefix}: unrecognized contentType.`);
    if (!AUDIENCES.includes(record.audience)) errors.push(`${prefix}: unrecognized audience.`);
    if (!ACCESS_LEVELS.includes(record.accessLevel)) errors.push(`${prefix}: unrecognized accessLevel.`);
    if (!DISCOVERY_STATES.includes(record.discoveryState)) errors.push(`${prefix}: unrecognized discoveryState.`);
    if (!REVIEW_STATES.includes(record.reviewState)) errors.push(`${prefix}: unrecognized reviewState.`);
    if (!RECORD_STATUSES.includes(record.status)) errors.push(`${prefix}: unrecognized status.`);
    if (!DUPLICATE_STATUSES.includes(record.duplicateStatus)) errors.push(`${prefix}: unrecognized duplicateStatus.`);
    if (record.interactivity && !INTERACTIVITY.includes(record.interactivity)) errors.push(`${prefix}: unrecognized interactivity.`);
    if (record.historicalPeriod && !HISTORICAL_PERIODS.includes(record.historicalPeriod)) errors.push(`${prefix}: unrecognized historicalPeriod.`);
    if (!Array.isArray(record.relationships)) errors.push(`${prefix}: relationships must be an array.`);
    if (!record.provenance?.sourceRegistry?.trim() || !record.provenance?.sourceRecordId?.trim()) errors.push(`${prefix}: source provenance is required.`);
    for (const mechanism of record.accessMechanisms ?? []) {
      if (!ACCESS_MECHANISMS.includes(mechanism)) errors.push(`${prefix}: unrecognized access mechanism "${mechanism}".`);
    }
    for (const relationship of record.relationships ?? []) {
      if (!RELATIONSHIP_TYPES.includes(relationship.type)) errors.push(`${prefix}: unrecognized relationship type.`);
      if (!RELATIONSHIP_EVIDENCE.includes(relationship.evidence)) errors.push(`${prefix}: unrecognized relationship evidence.`);
      if (!relationship.targetId?.trim() && !relationship.targetLabel?.trim()) errors.push(`${prefix}: relationship needs a target id or label.`);
      if (relationship.targetId === record.id) errors.push(`${prefix}: self-relationship is not allowed.`);
    }
    if (record.discoveryState === 'public') {
      if (!PUBLIC_ACCESS_LEVELS.has(record.accessLevel)) errors.push(`${prefix}: non-public/unknown access cannot be publicly discoverable.`);
      if (record.accessLevel === 'gated' && !(record.accessMechanisms ?? []).some((mechanism) => GATE_MECHANISMS.has(mechanism))) {
        errors.push(`${prefix}: gated public discovery needs an explicit gate mechanism.`);
      }
      if (record.reviewState === 'access-review-required') errors.push(`${prefix}: access-review-required cannot be publicly discoverable.`);
    }
  }

  for (const record of records) {
    if (!record || !Array.isArray(record.relationships)) continue;
    for (const relationship of record.relationships) {
      if (relationship.targetId && !records.some((target) => target?.id === relationship.targetId)) {
        errors.push(`Archive record "${record.id}" references missing relationship target "${relationship.targetId}".`);
      }
    }
  }
  return errors;
}

export function isLocalArchiveRoute(route: unknown): route is string {
  if (typeof route !== 'string' || !route.trim()) return false;
  if (/^[a-z][a-z\d+.-]*:/i.test(route) || route.startsWith('//') || route.includes('\\')) return false;
  const path = route.split(/[?#]/, 1)[0];
  if (route.startsWith('./')) return !path.split('/').slice(1).includes('..');
  return ['../#games', '../#brain-lounge', '../#library'].includes(route);
}
