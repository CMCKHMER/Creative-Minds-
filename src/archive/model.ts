/**
 * Canonical, data-level Archive contract. The static JSON keeps a small set of
 * legacy display fields for the existing Knowledge Explorer; this is the
 * normalized shape consumed by new Archive code.
 */
export const ARCHIVE_PRIMARY_CATEGORIES = [
  'History',
  'Heritage & Landmarks',
  'Culture & Society',
  'Geography',
  'Science & Exploration',
  'Learning',
  'Games & Activities',
  'Library',
  'Teacher Resources',
  'unclassified',
] as const;
export type ArchivePrimaryCategory = (typeof ARCHIVE_PRIMARY_CATEGORIES)[number];

export const ARCHIVE_CONTENT_TYPES = [
  'article', 'research', 'timeline', 'landmark', 'map', '3d-experience',
  'lesson', 'worksheet', 'quiz', 'assessment', 'activity', 'game', 'book',
  'media', 'teacher-tool', 'collection', 'unknown',
] as const;
export type ArchiveContentType = (typeof ARCHIVE_CONTENT_TYPES)[number];

export type ArchiveAudience = 'student' | 'teacher' | 'general' | 'mixed' | 'unknown';
export type ArchiveUnknownValue = 'unknown' | 'not-applicable';
export type ArchiveAccessLevel =
  | 'public'
  | 'gated'
  | 'private'
  | 'teacher-only'
  | 'restricted'
  | 'access-review-required'
  | 'unknown';
export type ArchiveAccessMechanism =
  | 'account'
  | 'assignment'
  | 'teacher-role'
  | 'guest-sample-cap'
  | 'download-restricted'
  | 'unknown';
export type ArchiveDiscoveryState = 'public' | 'excluded' | 'review-required';
export type ArchiveReviewState = 'complete' | 'human-review-required' | 'access-review-required';
export type ArchiveInteractivity = 'interactive' | 'non-interactive' | 'mixed' | 'unknown';
export type ArchiveRecordStatus =
  | 'classified-proposal'
  | 'unclassified'
  | 'not-archive'
  | 'coming-soon'
  | 'needs-human-review';
export type ArchiveDuplicateStatus =
  | 'unique'
  | 'related-content'
  | 'alternate-entry-point'
  | 'possible-duplicate'
  | 'media-edition'
  | 'legacy-candidate'
  | 'requires-human-review';
export type ArchiveRelationshipType =
  | 'relatedTo'
  | 'locatedAt'
  | 'partOfPeriod'
  | 'aboutPerson'
  | 'aboutPlace'
  | 'supportsTopic'
  | 'learningResourceFor'
  | 'interactiveVersionOf';

export type ArchiveHistoricalPeriod =
  | 'Origins'
  | 'Early Kingdoms'
  | 'Funan'
  | 'Chenla'
  | 'Angkor Era'
  | 'Middle Period'
  | 'Modern Cambodia'
  | 'Post-Angkor'
  | '1975–1979'
  | 'multi-period'
  | ArchiveUnknownValue;

/** Edges refer to stable Archive IDs; labels support future non-Archive entities. */
export type ArchiveRelationshipEvidence =
  | 'catalog-relatedContent'
  | 'catalog-relatedTopics'
  | 'catalog-relatedPlaces'
  | 'catalog-relatedPeople'
  | 'inventory-classification';

export interface ArchiveRelationship {
  type: ArchiveRelationshipType;
  targetId?: string;
  targetLabel?: string;
  evidence: ArchiveRelationshipEvidence;
}

export interface ArchiveProvenance {
  sourceRegistry: string;
  sourceRecordId: string;
  sourceReferences?: string[];
  decisionIds?: string[];
}

/** Required structural fields are explicit; descriptive metadata is optional. */
export interface ArchiveRecord {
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

  subcategory?: string | ArchiveUnknownValue;
  subject?: string | ArchiveUnknownValue;
  historicalPeriod?: ArchiveHistoricalPeriod;
  location?: string | ArchiveUnknownValue;
  accessMechanisms?: ArchiveAccessMechanism[];
  tags?: string[];
  keywords?: string[];
  relatedTopics?: string[];
  relatedPeople?: string[];
  relatedPlaces?: string[];
  interactivity?: ArchiveInteractivity;
  media?: string[];
}

export interface LegacyArchiveCatalogItem {
  id: string;
  title: string;
  description: string;
  href: string;
  category: string;
  primaryCategory: string;
  subcategory?: string;
  subject?: string;
  contentType: string;
  canonicalContentType: string;
  historicalPeriod?: string;
  location?: string;
  audience?: string[];
  audienceValue: string;
  interactive?: boolean;
  accessLevel: string;
  accessMechanisms: string[];
  discoveryState: string;
  reviewState: string;
  recordStatus: string;
  duplicateStatus: string;
  sourceRegistry: string;
  sourceReferences: string[];
  reviewDecisionIds: string[];
  tags?: string[];
  keywords?: string[];
  relatedTopics?: string[];
  relatedPeople?: string[];
  relatedPlaces?: string[];
  relatedContent?: string[];
  media?: string[];
}
