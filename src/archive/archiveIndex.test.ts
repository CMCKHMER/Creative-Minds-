import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ARCHIVE_INDEX, getPublicArchiveRecords, getRelatedArchiveRecords } from './index';
import type { ArchiveRecord } from './model';
import { isPubliclyDiscoverable, validateArchiveIndex } from './validation';

const root = process.cwd();
const publicRecords = getPublicArchiveRecords();
const record = (id: string): ArchiveRecord => {
  const found = ARCHIVE_INDEX.find((item) => item.id === id);
  if (!found) throw new Error(`Missing Archive fixture: ${id}`);
  return found;
};

describe('canonical Archive index', () => {
  it('maps the 29 existing Archive records into the typed model without changing their routes', () => {
    expect(ARCHIVE_INDEX).toHaveLength(29);
    expect(publicRecords).toHaveLength(23);
    expect(ARCHIVE_INDEX.filter((item) => item.discoveryState === 'review-required')).toHaveLength(6);
    expect(new Set(ARCHIVE_INDEX.map((item) => item.id)).size).toBe(29);
    expect(validateArchiveIndex(ARCHIVE_INDEX)).toEqual([]);
    expect(ARCHIVE_INDEX.every((item) => item.provenance.sourceRegistry === 'public/data/archive-catalog.json')).toBe(true);

    for (const item of ARCHIVE_INDEX) {
      const url = new URL(item.route, 'https://archive.test/subjects/cambodia-history.html');
      const file = url.pathname === '/' ? resolve(root, 'index.html') : resolve(root, 'public', url.pathname.replace(/^\//, ''));
      expect(existsSync(file), `${item.id}: ${item.route} should resolve to ${file}`).toBe(true);
    }
  });

  it('keeps audience independent from access and uses controlled vocabulary', () => {
    for (const item of ARCHIVE_INDEX) {
      expect(['student', 'teacher', 'general', 'mixed', 'unknown']).toContain(item.audience);
      expect(['public', 'gated', 'private', 'teacher-only', 'restricted', 'access-review-required', 'unknown']).toContain(item.accessLevel);
      expect(item.primaryCategory.trim()).not.toBe('');
      expect(item.contentType.trim()).not.toBe('');
    }
    expect(record('khmer-time-archive').audience).toBe('mixed');
    expect(record('learning-games').accessLevel).toBe('gated');
    expect(record('learning-games').audience).toBe('student');
  });

  it('does not make missing, unknown, review-required, private, teacher-only, or restricted access public', () => {
    const base = record('origins-data-lab');
    const unsafe: Partial<ArchiveRecord>[] = [
      { ...base, accessLevel: undefined },
      { ...base, reviewState: undefined },
      { ...base, accessLevel: 'unknown' },
      { ...base, accessLevel: 'access-review-required', discoveryState: 'public' },
      { ...base, accessLevel: 'private', discoveryState: 'public' },
      { ...base, accessLevel: 'teacher-only', discoveryState: 'public' },
      { ...base, accessLevel: 'restricted', discoveryState: 'public' },
      { ...base, discoveryState: 'review-required' },
      { ...base, accessLevel: 'gated', accessMechanisms: [] },
      { ...base, accessLevel: 'gated', accessMechanisms: ['guest-sample-cap'] },
      { ...base, reviewState: 'access-review-required' },
    ];
    for (const candidate of unsafe) expect(isPubliclyDiscoverable(candidate)).toBe(false);
  });

  it('reports duplicate IDs and dangling relationship targets instead of repairing them', () => {
    const duplicate: ArchiveRecord[] = [...ARCHIVE_INDEX, { ...record('science') }];
    expect(validateArchiveIndex(duplicate).some((issue) => issue.includes('duplicate id'))).toBe(true);
    const dangling = ARCHIVE_INDEX.map((item) => item.id === 'science'
      ? { ...item, relationships: [...item.relationships, { type: 'relatedTo' as const, targetId: 'missing-archive-id', evidence: 'catalog-relatedContent' as const }] }
      : item);
    expect(validateArchiveIndex(dangling).some((issue) => issue.includes('missing relationship target'))).toBe(true);
  });

  it('honors ARCH-DEC-001 and excludes each unverified route from public discovery', () => {
    const protectedIds = [
      'origins-deep-time', 'before-angkor', 'sambor-prei-kuk', 'oudong-lab', 'solar-system', 'reading-room',
    ];
    for (const id of protectedIds) {
      expect(record(id).discoveryState).toBe('review-required');
      expect(record(id).accessLevel).toBe('access-review-required');
      expect(record(id).provenance.decisionIds).toContain('ARCH-DEC-001');
      expect(publicRecords.some((item) => item.id === id)).toBe(false);
    }
    expect(record('reading-room').provenance.decisionIds).toContain('ARCH-DEC-005');
  });

  it('keeps teacher books, private tests, mini-mock answer data, and answer seals out of the index', () => {
    const serialized = JSON.stringify(ARCHIVE_INDEX).toLowerCase();
    for (const forbidden of [
      'teacher-command-center.html', '/private/', 'answer-seals', 'teacher-key',
      'mini-mock-bank.json', 'world-class-1/', 'correctindex', 'broken promises dark gothic', 'biweek-planner/tests/',
    ]) expect(serialized).not.toContain(forbidden);
    expect(record('reading-room').discoveryState).toBe('review-required');
  });

  it('preserves the gated game collections without bypassing their account/sample gates', () => {
    for (const id of ['learning-games', 'brain-lounge']) {
      const gameCollection = record(id);
      expect(gameCollection.discoveryState).toBe('public');
      expect(gameCollection.accessLevel).toBe('gated');
      expect(gameCollection.accessMechanisms).toContain('account');
      expect(gameCollection.accessMechanisms).toContain('guest-sample-cap');
      expect(publicRecords.find((item) => item.id === id)).toBeDefined();
    }
    expect(record('learning-games').provenance.sourceReferences).toContain('src/data/learningGames.ts');
    expect(record('brain-lounge').provenance.sourceReferences).toContain('src/games/registry.ts');
    expect(record('brain-lounge').provenance.sourceRegistry).toBe('public/data/archive-catalog.json');
  });

  it('allows possible duplicates and related records to coexist without consolidation', () => {
    const earlyIds = ['period-early-kingdoms', 'period-funan', 'period-chenla'];
    for (const id of earlyIds) {
      expect(record(id).duplicateStatus).toBe('possible-duplicate');
      expect(record(id).route).toBe('./khmer-time-archive.html#early');
      expect(record(id).provenance.decisionIds).toContain('ARCH-DEC-009');
      expect(publicRecords.some((item) => item.id === id)).toBe(true);
    }
    expect(new Set(earlyIds.map((id) => record(id).id)).size).toBe(3);
    expect(record('khmer-history-hub').id).not.toBe(record('khmer-time-archive').id);
    expect(record('origins-deep-time').id).not.toBe(record('origins-data-lab').id);
  });

  it('keeps relationship edges typed, stable-ID based, valid, and public lookups fail closed', () => {
    for (const item of ARCHIVE_INDEX) {
      for (const relation of item.relationships) {
        expect(['relatedTo', 'locatedAt', 'partOfPeriod', 'aboutPerson', 'aboutPlace', 'supportsTopic', 'learningResourceFor', 'interactiveVersionOf']).toContain(relation.type);
        expect(relation.targetId || relation.targetLabel).toBeTruthy();
        expect(relation.targetId).not.toBe(item.id);
      }
    }
    expect(record('angkor-wat').relationships).toContainEqual(expect.objectContaining({ type: 'partOfPeriod', targetId: 'period-angkor' }));
    expect(record('period-middle').relationships).toContainEqual(expect.objectContaining({ type: 'interactiveVersionOf', targetId: 'oudong-lab' }));
    expect(record('khmer-time-archive').relationships.some((relationship) => relationship.type === 'aboutPlace' && relationship.targetLabel === 'Cambodia')).toBe(true);
    expect(record('origins-data-lab').relationships.some((relationship) => relationship.type === 'supportsTopic')).toBe(true);
    const history = getRelatedArchiveRecords('khmer-time-archive');
    expect(history.map((item) => item.id)).toContain('khmer-history-hub');
    expect(history.some((item) => item.discoveryState !== 'public' || item.accessLevel === 'access-review-required')).toBe(false);
    expect(getRelatedArchiveRecords('reading-room')).toEqual([]);
    expect(getRelatedArchiveRecords('not-an-archive-record')).toEqual([]);
  });

  it('preserves authored timeline fragments and existing alternate entry points', () => {
    const timeline = readFileSync(resolve(root, 'public/subjects/khmer-time-archive.html'), 'utf8');
    for (const hash of ['origins', 'early', 'angkor', 'middle', 'modern']) {
      expect(timeline).toContain(hash);
    }
    expect(record('period-funan').route).toBe(record('period-chenla').route);
    expect(record('angkor-wat').route).toBe('./angkor-wat-3d.html');
    expect(record('cambodia-map').route).toBe('./cambodia-map-3d.html');
    expect(record('phnom-penh-map').route).toBe('./phnom-penh-3d.html');
  });
});
