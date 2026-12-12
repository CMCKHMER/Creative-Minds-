/** Normalized, read-only inventory. This is not an authorization or navigation service. */
import libraryCatalog from '../../public/library/catalog.json';
import { LEARNING_GAMES } from '../data/learningGames';
import { ALL_READER_WORKBOOKS } from '../data/readerWorkbooks';
import { TOEFL_JUNIOR_ASSESSMENTS } from '../data/toeflJuniorAssessments';
import { BRAIN_GAMES } from '../games/registry';
import { AI_FUTURE_CARDS } from '../data/aiFutureCards';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';
import { CLASSROOM_ASSIGNMENTS } from '../data/assignments';
import { RESOURCE_CATALOG } from '../data/landingData';
import { knownRoute } from './coreMemoryCatalog';
import type { readUniverseMemory } from './coreUniverseCatalog';
import { graphActivityRoute, graphActivitySkills, graphKey } from './universeGraph';
import type { CoreMemorySnapshot } from './coreMemory';
import type { CoreAccess, CoreSurvey } from './coreDecision';

type Catalog = ReturnType<typeof readUniverseMemory>;
type Requirement = { type: string; id: string };
export type ContentItem = Readonly<{
  id: string; memoryId: string | null; title: string; type: string; route: string | null; world: string | null;
  skills: readonly string[]; level: string | null; duration: string | null; updatedAt: string | null;
  prerequisites: readonly Requirement[]; unlockRequirements: readonly Requirement[];
  availability: 'available' | 'unknown' | 'unavailable'; recommendable: boolean; source: string;
}>;
export type ContentStatus = 'available' | 'locked' | 'unknown' | 'unavailable';

const indexCache = new WeakMap<Catalog, readonly ContentItem[]>();
/** Data-derived IDs remain stable across title changes; routes are always re-resolved. */
export function buildContentIndex(catalog: Catalog): readonly ContentItem[] {
  const cached = indexCache.get(catalog); if (cached) return cached;
  const items: ContentItem[] = [];
  function add(item: Partial<ContentItem> & Pick<ContentItem, 'id' | 'title' | 'type' | 'route' | 'source'>) {
    const destination = catalog.destinations.find((d) => d.id === item.route);
    items.push({ memoryId: null, world: destination?.world ?? destination?.pathway ?? null, skills: [], level: null, duration: null,
      updatedAt: null, prerequisites: [], unlockRequirements: destination?.requirements ?? [], availability: 'available', recommendable: false, ...item });
  }
  for (const d of catalog.destinations) add({ id: `destination:${d.id}`, title: d.title, type: 'destination', route: d.id, source: 'sitePages' });
  for (const game of LEARNING_GAMES) add({ id: `game:${game.id}`, memoryId: `game:${game.id}`, title: game.title, type: 'game', route: 'games', skills: [game.skill.toLowerCase()], level: game.level, duration: game.duration, availability: game.externalUrl?.startsWith('http') ? 'unknown' : 'available', prerequisites: [{ type: 'account', id: 'verified-cmc' }], recommendable: true, source: 'learningGames' });
  for (const game of BRAIN_GAMES) add({ id: `arcade:${game.id}`, title: game.title, type: 'game', route: 'brain-lounge', skills: [],
    prerequisites: [{ type: 'account', id: 'verified-cmc' }], availability: game.status !== 'live' ? 'unavailable' : game.mode === 'external' || !game.mode || (game.mode === 'react' && !game.load) || (game.mode === 'standalone' && !game.launchUrl) ? 'unknown' : 'available', recommendable: true, source: 'games/registry' });
  for (const book of ALL_READER_WORKBOOKS.filter((wb) => libraryCatalog.books.some((entry) => 'workbook' in entry && (entry.workbook === wb.id || entry.workbook === wb.drillSlug)))) add({ id: `workbook:${book.id}`, memoryId: `workbook:${book.id}`, title: book.title, type: 'lesson', route: 'library', skills: ['reading'], level: book.gradeLabel, prerequisites: [{ type: 'account', id: 'verified-cmc' }], recommendable: true, source: 'readerWorkbooks' });
  for (const a of TOEFL_JUNIOR_ASSESSMENTS) add({ id: `assessment:${a.id}`, memoryId: a.id, title: a.title, type: 'assessment', route: 'toefl-junior-assessments', skills: [a.skill.toLowerCase()], level: a.assignment.gradeBand, duration: a.assignment.duration, prerequisites: [{ type: 'account', id: 'verified-cmc' }], recommendable: true, source: 'toeflJuniorAssessments' });
  for (const item of RESOURCE_CATALOG) {
    const a = CLASSROOM_ASSIGNMENTS[item.id];
    if (a) add({ id: `resource:${item.id}`, title: item.title, type: 'teacher-resource', route: 'resources', skills: a.skillFocus, level: a.gradeBand, duration: a.duration, prerequisites: [{ type: 'account', id: 'verified-cmc' }], recommendable: true, source: 'landingData + assignments' });
  }
  for (const grade of KID_GRADE_RESOURCES) add({ id: `pathway:kid-${grade.grade}`, title: `Kid ${grade.grade}`, type: 'pathway', route: 'kid-grades', level: `Kid ${grade.grade}`, availability: grade.status === 'available' ? 'available' : 'unavailable', source: 'kidGradeResources' });
  for (const grade of KID_GRADE_RESOURCES) for (const item of grade.materials) add({ id: `student:${item.id}`, title: item.title, type: 'student-activity', route: 'kid-grades', level: `Kid ${grade.grade}`, prerequisites: [{ type: 'account', id: 'verified-cmc' }], availability: item.hideUntilShared || item.shareDoc || !item.href.startsWith('./') ? 'unknown' : grade.status === 'available' ? 'available' : 'unavailable', recommendable: true, source: 'kidGradeResources' });
  // Roadmap labels describe future capabilities, not live AI activities.
  for (const card of AI_FUTURE_CARDS) add({ id: `ai-roadmap:${card.id}`, title: card.title, type: 'ai-roadmap', route: null, availability: 'unavailable', source: 'aiFutureCards' });
  // Remaining graph nodes include TOEFL sections, demos, teacher units, achievements and artifacts.
  for (const node of catalog.graph.nodes) {
    if (!['activity', 'lesson', 'assessment', 'achievement', 'artifact', 'learning-area'].includes(node.kind)) continue;
    if (items.some((item) => item.memoryId === node.id)) continue;
    const route = graphActivityRoute(catalog.graph, node.id);
    const isDemo = node.id.startsWith('demo:');
    const safeActivity = isDemo || node.id === 'toefl-mini-test' || node.id === 'toefl-speaking-practice' || /^toefl-ibt-(reading|listening|speaking|writing)$/.test(node.id);
    const requirements = node.id === 'toefl-mini-test' || isDemo ? [] : safeActivity ? [{ type: 'account', id: 'verified-cmc' }] : [];
    add({ id: `${node.kind}:${node.id}`, memoryId: ['activity', 'assessment', 'lesson'].includes(node.kind) ? node.id : null,
      title: node.title, type: node.kind, route, skills: graphActivitySkills(catalog.graph, node.id), prerequisites: requirements,
      availability: route && safeActivity ? 'available' : 'unknown', recommendable: Boolean(route && safeActivity), source: 'universeGraph' });
  }
  const immutable = Object.freeze(items.map((item) => Object.freeze({ ...item, skills: Object.freeze([...item.skills]),
    prerequisites: Object.freeze(item.prerequisites.map((r) => Object.freeze({ ...r }))),
    unlockRequirements: Object.freeze(item.unlockRequirements.map((r) => Object.freeze({ ...r }))) })));
  indexCache.set(catalog, immutable);
  return immutable;
}

/** Unknown authorization, unhandled prerequisites and unavailable sharing all fail closed. */
export function contentStatus(item: ContentItem, catalog: Catalog, access: CoreAccess, survey: CoreSurvey | null): ContentStatus {
  if (item.availability !== 'available') return item.availability;
  if (!item.route || !knownRoute(item.route) || !catalog.destinations.some((d) => d.id === item.route)) return 'unavailable';
  if (item.memoryId && (!(['activity', 'lesson', 'assessment'] as const).some((kind) => catalog.graph.get(graphKey(kind, item.memoryId!))) || graphActivityRoute(catalog.graph, item.memoryId) !== item.route)) return 'unavailable';
  const requirements = [...item.prerequisites, ...item.unlockRequirements];
  // These three sectors are survey-gated in cmc-galaxy-worlds even while the map has not loaded.
  if (['library', 'gep-isec', 'announcements'].includes(item.route) && !requirements.some((r) => r.type === 'survey')) requirements.push({ type: 'survey', id: 'map' });
  for (const req of requirements) {
    if (req.type === 'survey') { if (!survey) return 'unknown'; if (!survey.charted.includes(item.route)) return 'locked'; continue; }
    const gate = req.type === 'account' ? 'account' : req.type === 'clearance' ? req.id : '';
    if (!['account', 'teacher', 'member', 'planner', 'admin', 'classroom'].includes(gate)) return 'unknown';
    const value = access[gate as keyof CoreAccess];
    if (value === false) return 'locked';
    if (value !== true) return 'unknown';
  }
  return 'available';
}

export function completionState(item: ContentItem, memory: CoreMemorySnapshot): 'completed' | 'observed' | 'unknown' {
  if (item.memoryId && memory.learning.completedActivities?.some(({ id }) => id === item.memoryId)) return 'completed';
  if (item.type === 'achievement' && memory.learning.achievements?.some(({ id }) => `achievement:${id}` === item.id)) return 'observed';
  if (item.type === 'artifact' && memory.learning.artifactsDiscovered?.some((id) => `artifact:${id}` === item.id)) return 'observed';
  return 'unknown';
}

export function readContentIndex(catalog: Catalog, memory: CoreMemorySnapshot, access: CoreAccess, survey: CoreSurvey | null) {
  const items = buildContentIndex(catalog);
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  return items.map((item) => ({ ...item, completion: completionState(item, memory), status: counts.get(item.id) === 1 ? contentStatus(item, catalog, access, survey) : 'unavailable' as const }));
}

export type ContentIssue = { code: 'duplicate-id' | 'broken-route' | 'missing-content' | 'removed-memory' | 'locked-recommendation' | 'outdated-recommendation'; id: string };
/** Call with the current index/context. Never interprets missing history as a completion. */
export function validateContentIndex(items: readonly ContentItem[], catalog: Catalog, memory: CoreMemorySnapshot, access: CoreAccess, survey: CoreSurvey | null, recommendation?: { id: string; route: string; title: string }): ContentIssue[] {
  const issues: ContentIssue[] = []; const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.id)) issues.push({ code: 'duplicate-id', id: item.id });
    seen.add(item.id);
    if (!item.title || (item.recommendable && item.memoryId && (!(['activity', 'lesson', 'assessment'] as const).some((kind) => catalog.graph.get(graphKey(kind, item.memoryId!))) || graphActivityRoute(catalog.graph, item.memoryId) !== item.route))) issues.push({ code: 'missing-content', id: item.id });
    if (item.route && (!knownRoute(item.route) || !catalog.destinations.some((d) => d.id === item.route))) issues.push({ code: 'broken-route', id: item.id });
  }
  const memoryIds = new Set([...(memory.learning.completedActivities ?? []).map((row) => row.id), ...memory.session.recentLearningActivities.map((row) => row.id), ...(memory.session.currentTask ? [memory.session.currentTask] : []), ...(memory.learning.assessmentPerformance ?? []).map((row) => row.id)]);
  for (const id of memoryIds) if (!items.some((item) => item.memoryId === id)) issues.push({ code: 'removed-memory', id });
  if (recommendation) {
    const item = items.find((row) => row.id === recommendation.id);
    if (!item || items.filter((row) => row.id === recommendation.id).length !== 1 || item.route !== recommendation.route || item.title !== recommendation.title) issues.push({ code: 'outdated-recommendation', id: recommendation.id });
    else if (contentStatus(item, catalog, access, survey) !== 'available') issues.push({ code: 'locked-recommendation', id: recommendation.id });
  }
  return issues;
}

/** Match actual indexed titles only; do not turn arbitrary language into invented content. */
export function searchContent(items: readonly ContentItem[], query: string): string[] {
  const words = (query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter((word) => word.length >= 3 && !['the', 'and', 'for', 'show', 'find', 'open', 'recommend', 'activity', 'practice'].includes(word));
  if (!words.length) return [];
  const phrase = words.join(' ');
  return items.filter((item) => item.recommendable && item.title.toLowerCase().includes(phrase)).map((item) => item.id).slice(0, 12);
}
