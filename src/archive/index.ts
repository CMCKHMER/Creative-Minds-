import legacyCatalog from '../../public/data/archive-catalog.json';
import type {
  ArchiveAccessLevel,
  ArchiveAccessMechanism,
  ArchiveAudience,
  ArchiveContentType,
  ArchiveDiscoveryState,
  ArchiveDuplicateStatus,
  ArchiveHistoricalPeriod,
  ArchiveInteractivity,
  ArchivePrimaryCategory,
  ArchiveRecord,
  ArchiveRelationship,
  ArchiveRecordStatus,
  ArchiveReviewState,
} from './model';
import type { LegacyArchiveCatalogItem } from './model';
import { isPubliclyDiscoverable } from './validation';

const sourceItems = legacyCatalog.items as LegacyArchiveCatalogItem[];

function sourceValue<T extends string>(value: string, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? value as T : fallback;
}

const categories: readonly ArchivePrimaryCategory[] = [
  'History', 'Heritage & Landmarks', 'Culture & Society', 'Geography', 'Science & Exploration',
  'Learning', 'Games & Activities', 'Library', 'Teacher Resources', 'unclassified',
];
const contentTypes: readonly ArchiveContentType[] = [
  'article', 'research', 'timeline', 'landmark', 'map', '3d-experience', 'lesson', 'worksheet',
  'quiz', 'assessment', 'activity', 'game', 'book', 'media', 'teacher-tool', 'collection', 'unknown',
];
const audiences: readonly ArchiveAudience[] = ['student', 'teacher', 'general', 'mixed', 'unknown'];
const accessLevels: readonly ArchiveAccessLevel[] = [
  'public', 'gated', 'private', 'teacher-only', 'restricted', 'access-review-required', 'unknown',
];
const discoveryStates: readonly ArchiveDiscoveryState[] = ['public', 'excluded', 'review-required'];
const reviewStates: readonly ArchiveReviewState[] = ['complete', 'human-review-required', 'access-review-required'];
const duplicateStatuses: readonly ArchiveDuplicateStatus[] = [
  'unique', 'related-content', 'alternate-entry-point', 'possible-duplicate', 'media-edition', 'legacy-candidate', 'requires-human-review',
];
const recordStatuses: readonly ArchiveRecordStatus[] = [
  'classified-proposal', 'unclassified', 'not-archive', 'coming-soon', 'needs-human-review',
];
const accessMechanisms: readonly ArchiveAccessMechanism[] = [
  'account', 'assignment', 'teacher-role', 'guest-sample-cap', 'download-restricted', 'unknown',
];
const historicalPeriodMap: Record<string, ArchiveHistoricalPeriod> = {
  'Origins to contemporary Cambodia': 'multi-period',
  'Origins / prehistoric Cambodia': 'Origins',
  'Funan and Chenla': 'Early Kingdoms',
  'Angkor era': 'Angkor Era',
  'Chenla / Early Kingdoms': 'Early Kingdoms',
  'Angkor-period heritage': 'Angkor Era',
  'Middle Period': 'Middle Period',
  'Post-Angkor / Phnom Penh history': 'Post-Angkor',
  'Modern Phnom Penh; palace established in the 19th century': 'Modern Cambodia',
  'Contemporary heritage institution': 'unknown',
  'Independence and Modern Cambodia': 'Modern Cambodia',
  '1975–1979': '1975–1979',
  'Multiple historical periods': 'multi-period',
  'Deep time to present (map layers)': 'multi-period',
  'Contemporary Cambodia': 'Modern Cambodia',
  Funan: 'Funan',
  Chenla: 'Chenla',
  'Angkor-period': 'Angkor Era',
  'Origins': 'Origins',
  'Modern Cambodia': 'Modern Cambodia',
};

const periodMembershipEdges = new Set([
  'before-angkor:period-funan', 'before-angkor:period-chenla',
  'angkor-wat:period-angkor', 'sambor-prei-kuk:period-chenla',
  'oudong-lab:period-middle', 'independence-monument:period-modern',
  'memory-archive:period-modern',
]);
const interactiveVersionEdges = new Set([
  'period-angkor:angkor-wat', 'period-chenla:sambor-prei-kuk', 'period-middle:oudong-lab',
]);

function toRecord(item: LegacyArchiveCatalogItem): ArchiveRecord {
  const relationships: ArchiveRelationship[] = (item.relatedContent ?? []).map((targetId) => {
    const edge = `${item.id}:${targetId}`;
    return {
      type: periodMembershipEdges.has(edge)
        ? 'partOfPeriod' as const
        : interactiveVersionEdges.has(edge) ? 'interactiveVersionOf' as const : 'relatedTo' as const,
      targetId,
      evidence: periodMembershipEdges.has(edge) || interactiveVersionEdges.has(edge)
        ? 'inventory-classification' as const
        : 'catalog-relatedContent' as const,
    };
  });
  relationships.push(...(item.relatedTopics ?? []).map((targetLabel) => ({
    type: 'supportsTopic' as const,
    targetLabel,
    evidence: 'catalog-relatedTopics' as const,
  })));
  relationships.push(...(item.relatedPlaces ?? []).map((targetLabel) => ({
    type: 'aboutPlace' as const,
    targetLabel,
    evidence: 'catalog-relatedPlaces' as const,
  })));
  relationships.push(...(item.relatedPeople ?? []).map((targetLabel) => ({
    type: 'aboutPerson' as const,
    targetLabel,
    evidence: 'catalog-relatedPeople' as const,
  })));
  const interactive = item.interactive === true
    ? 'interactive'
    : item.interactive === false ? 'non-interactive' : 'unknown';
  return {
    id: item.id,
    title: item.title,
    description: item.description,
    route: item.href,
    primaryCategory: sourceValue(item.primaryCategory, categories, 'unclassified'),
    subcategory: item.subcategory || 'unknown',
    contentType: sourceValue(item.canonicalContentType, contentTypes, 'unknown'),
    subject: item.subject || 'unknown',
    historicalPeriod: item.historicalPeriod
      ? (historicalPeriodMap[item.historicalPeriod] ?? 'unknown')
      : 'unknown',
    location: item.location || 'unknown',
    audience: sourceValue(item.audienceValue, audiences, 'unknown'),
    accessLevel: sourceValue(item.accessLevel, accessLevels, 'unknown'),
    accessMechanisms: (item.accessMechanisms ?? []).map((mechanism) => sourceValue(mechanism, accessMechanisms, 'unknown')),
    discoveryState: sourceValue(item.discoveryState, discoveryStates, 'review-required'),
    reviewState: sourceValue(item.reviewState, reviewStates, 'access-review-required'),
    tags: item.tags,
    keywords: item.keywords,
    relatedTopics: item.relatedTopics,
    relatedPeople: item.relatedPeople,
    relatedPlaces: item.relatedPlaces,
    relationships,
    interactivity: interactive as ArchiveInteractivity,
    media: item.media,
    provenance: {
      sourceRegistry: item.sourceRegistry,
      sourceRecordId: item.id,
      sourceReferences: item.sourceReferences,
      decisionIds: item.reviewDecisionIds,
    },
    status: sourceValue(item.recordStatus, recordStatuses, 'unclassified'),
    duplicateStatus: sourceValue(item.duplicateStatus, duplicateStatuses, 'requires-human-review'),
  };
}

/** Canonical typed representation of the existing 29-record Archive catalog. */
export const ARCHIVE_INDEX: readonly ArchiveRecord[] = sourceItems.map(toRecord);

/**
 * Public discovery is explicit and fail-closed. A present record is not
 * discoverable unless its discovery state and access state both allow it.
 */
export function getPublicArchiveRecords(): ArchiveRecord[] {
  return ARCHIVE_INDEX.filter(isPubliclyDiscoverable);
}

/** Returns only publicly discoverable related records, safe for future public UI use. */
export function getRelatedArchiveRecords(recordId: string): ArchiveRecord[] {
  const publicRecords = getPublicArchiveRecords();
  const source = publicRecords.find((record) => record.id === recordId);
  if (!source) return [];
  const targetIds = new Set(source.relationships.flatMap((relationship) => relationship.targetId ? [relationship.targetId] : []));
  return publicRecords.filter((record) => targetIds.has(record.id));
}
