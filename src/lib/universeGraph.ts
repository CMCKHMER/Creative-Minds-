/** Grounded knowledge, not an authorization service. IDs are namespaced by kind. */
import { LEARNING_GAMES } from '../data/learningGames';
import { MINI_MOCK_SKILLS } from '../data/miniMockTest';
import { TOEFL_JUNIOR_ASSESSMENTS } from '../data/toeflJuniorAssessments';
import { ALL_READER_WORKBOOKS } from '../data/readerWorkbooks';
import { ACHIEVEMENTS } from './progress';
import { HORIZON_GATES } from './eventHorizon';
import { atlasDestinations, corePathLabel, SPEAKING_PRACTICE } from './coreSearch';
import type { CoreMemorySnapshot } from './coreMemory';

export type NodeKind = 'world' | 'destination' | 'learning-area' | 'skill' | 'lesson' | 'assessment' | 'activity' | 'achievement' | 'artifact' | 'requirement' | 'user' | 'recommendation';
export type Relation = 'contains' | 'classified-in' | 'develops' | 'measures' | 'opens-at' | 'related-to' | 'points-to' | 'requires' | 'completed' | 'observed-achievement' | 'discovered' | 'suggests' | 'supports' | 'visited';
export interface GraphNode { key: string; kind: NodeKind; id: string; title: string; thresholds?: Readonly<{ days: number; active: number; missions: number; destinations: number }> }
export interface GraphEdge { from: string; relation: Relation; to: string; source: string }
export type GraphInput = { nodes: readonly GraphNode[]; edges: readonly GraphEdge[] };
export const graphKey = (kind: NodeKind, id: string) => `${kind}:${id}`;

/** Validate endpoints and make direction/provenance explicit. Multiple sources may support an edge. */
export function createUniverseGraph(input: GraphInput) {
  const nodes = new Map<string, GraphNode>();
  for (const node of input.nodes) {
    if (node.key !== graphKey(node.kind, node.id) || nodes.has(node.key)) throw new Error(`Invalid or duplicate graph node: ${node.key}`);
    nodes.set(node.key, Object.freeze({ ...node }));
  }
  const edges = input.edges.map((edge) => {
    if (!nodes.has(edge.from) || !nodes.has(edge.to) || !edge.source) throw new Error(`Invalid graph edge: ${edge.from} ${edge.relation} ${edge.to}`);
    return Object.freeze({ ...edge });
  });
  const out = new Map<string, GraphEdge[]>();
  const incoming = new Map<string, GraphEdge[]>();
  for (const edge of edges) {
    out.set(edge.from, [...(out.get(edge.from) ?? []), edge]);
    incoming.set(edge.to, [...(incoming.get(edge.to) ?? []), edge]);
  }
  return Object.freeze({
    nodes: Object.freeze([...nodes.values()]), edges: Object.freeze(edges),
    get: (key: string) => nodes.get(key),
    outgoing: (key: string, relation?: Relation) => (out.get(key) ?? []).filter((edge) => !relation || edge.relation === relation),
    incoming: (key: string, relation?: Relation) => (incoming.get(key) ?? []).filter((edge) => !relation || edge.relation === relation),
  });
}
export type UniverseGraph = ReturnType<typeof createUniverseGraph>;

export interface GraphGalaxy {
  worlds: readonly { route: string; name: string; signal?: string; gate?: string }[];
  artifacts: readonly { id: string; world: string; name: string; destination: string }[];
  collectibles: readonly { id: string; name: string }[];
}

export function buildUniverseGraph(galaxy?: GraphGalaxy): UniverseGraph {
  const nodes = new Map<string, GraphNode>(); const edges: GraphEdge[] = [];
  const node = (kind: NodeKind, id: string, title = id) => {
    const key = graphKey(kind, id); if (!nodes.has(key)) nodes.set(key, { key, kind, id, title }); return key;
  };
  const edge = (from: string, relation: Relation, to: string, source: string) => edges.push({ from, relation, to, source });
  const dest = (id: string, title?: string) => node('destination', id, title);
  const skill = (id: string) => node('skill', id.toLowerCase());
  const pages = atlasDestinations(true);
  for (const page of pages) {
    const d = dest(page.id, page.title);
    const label = corePathLabel(page.id);
    // Atlas categories are presentation classification, not physical containment.
    if (label) edge(d, 'classified-in', node('world', label), 'src/lib/coreSearch.ts:corePathLabel');
  }
  const exam = dest('toefl-ibt-exam', 'TOEFL iBT exam');
  edge(exam, 'classified-in', node('world', 'TOEFL World'), 'src/App.tsx:standalone-exam');
  for (const world of galaxy?.worlds ?? []) {
    const w = node('world', world.name); const d = dest(world.route);
    edge(w, 'contains', d, 'public/assets/js/cmc-galaxy-worlds.js:worlds');
    if (world.signal) edge(d, 'requires', node('requirement', `survey:${world.signal}`), 'public/assets/js/cmc-galaxy-worlds.js:survey');
    if (world.gate) edge(d, 'requires', node('requirement', `clearance:${world.gate}`), 'public/assets/js/cmc-galaxy-worlds.js:worlds');
  }
  for (const id of ['toefl-ibt-exam', 'toefl-ibt-mock', SPEAKING_PRACTICE.id]) edge(dest(id), 'requires', node('requirement', 'account:verified-cmc'), 'src/App.tsx and public/toefl-ibt');
  for (const [route, gate] of [['lms-workspace', 'teacher'], ['toefl-mini-test', 'member'], ['toefl-itp-planner', 'planner'], ['live-results', 'classroom'], ['users-admin', 'admin']] as const)
    edge(dest(route), 'requires', node('requirement', `clearance:${gate}`), 'src/App.tsx:access');
  const activity = (kind: 'activity' | 'lesson' | 'assessment', id: string, title: string, route: string, source: string) => {
    const a = node(kind, id, title); edge(dest(route), 'contains', a, source); edge(a, 'opens-at', dest(route), source); return a;
  };
  for (const game of LEARNING_GAMES) {
    const a = activity('activity', `game:${game.id}`, game.title, 'games', 'src/data/learningGames.ts');
    edge(a, 'develops', skill(game.skill), 'src/data/learningGames.ts:skill');
  }
  for (const workbook of ALL_READER_WORKBOOKS) {
    const a = activity('lesson', `workbook:${workbook.id}`, workbook.title, 'library', 'src/data/readerWorkbooks.ts');
    edge(a, 'develops', skill('reading'), 'src/data/readerWorkbooks.ts');
  }
  for (const assessment of TOEFL_JUNIOR_ASSESSMENTS) {
    const a = activity('assessment', assessment.id, assessment.title, 'toefl-junior-assessments', 'src/data/toeflJuniorAssessments.ts');
    edge(a, 'measures', skill(assessment.skill), 'src/data/toeflJuniorAssessments.ts:skill');
  }
  for (const part of ['reading', 'listening', 'speaking', 'writing']) {
    const a = activity('assessment', `toefl-ibt-${part}`, `TOEFL iBT ${part}`, 'toefl-ibt-exam', 'public/toefl-ibt/index.html');
    edge(a, part === 'speaking' || part === 'writing' ? 'develops' : 'measures', skill(part), 'public/toefl-ibt/index.html');
    // The app mock card leads to the standalone exam; it is the safe SPA recommendation.
    edge(a, 'opens-at', dest('toefl-ibt-mock'), 'src/components/TOEFLiBTCard.tsx');
  }
  const speaking = activity('activity', SPEAKING_PRACTICE.id, SPEAKING_PRACTICE.title, SPEAKING_PRACTICE.id, 'src/lib/coreSearch.ts:SPEAKING_PRACTICE');
  edge(speaking, 'develops', skill('speaking'), 'public/toefl-ibt/toeflspeaking-MIGRATED.html');
  const mini = activity('assessment', 'toefl-mini-test', 'TOEFL Mini Mock', 'toefl-mini-test', 'src/components/MiniMockTest.tsx');
  for (const s of MINI_MOCK_SKILLS) edge(mini, 'measures', skill(s), 'src/data/miniMockTest.ts:MINI_MOCK_SKILLS');
  const miniAlias = node('activity', 'practice:mini-mock', 'TOEFL Mini Mock completion');
  edge(miniAlias, 'opens-at', dest('toefl-mini-test'), 'src/components/MiniMockTest.tsx:rewardCompletion');
  for (const [id, title] of [['auto-grader', 'Auto-grader demo'], ['worksheet-maker', 'Worksheet maker demo'], ['roster', 'Roster demo']] as const)
    activity('activity', `demo:${id}`, title, 'interactive-demo', 'src/components/InteractiveShowcase.tsx');
  const book = node('learning-area', 'world-class-1', "World Class 1 Teacher's Book");
  edge(dest('gep-isec'), 'contains', book, 'src/components/GEPISecHub.tsx');
  edge(book, 'requires', node('requirement', 'clearance:teacher'), 'src/components/GEPISecHub.tsx:teacherOnly');
  for (let i = 1; i <= 12; i++) edge(book, 'contains', node('lesson', `world-class-1-unit-${i}`, `World Class 1 Unit ${i}`), 'public/gep/world-class-1/');
  for (const a of ACHIEVEMENTS) node('achievement', a.id, a.title);
  const archive = node('learning-area', 'last-light-archive', 'Last Light archive');
  edge(dest('event-horizon'), 'contains', archive, 'src/components/EventHorizon.tsx');
  for (const gate of HORIZON_GATES) {
    const key = node('requirement', `horizon:${gate.id}`, gate.name);
    const { days, active, missions, destinations } = gate;
    nodes.set(key, { ...nodes.get(key)!, thresholds: Object.freeze({ days, active, missions, destinations }) });
    edge(archive, 'requires', key, 'src/lib/eventHorizon.ts:HORIZON_GATES');
  }
  for (const a of galaxy?.artifacts ?? []) {
    const artifact = node('artifact', a.id, a.name);
    const world = galaxy?.worlds.find((w) => w.route === a.world);
    if (world) edge(node('world', world.name), 'contains', artifact, 'public/assets/js/cmc-galaxy-worlds.js:artifacts');
    edge(artifact, 'points-to', dest(a.destination), 'public/assets/js/cmc-galaxy-worlds.js:artifacts');
    if (a.world !== a.destination) edge(dest(a.world), 'related-to', dest(a.destination), 'public/assets/js/cmc-galaxy-worlds.js:artifacts');
  }
  for (const a of galaxy?.collectibles ?? []) node('artifact', a.id, a.name);
  for (const id of ['toefl-junior-assessments', 'toefl-mini-test', 'toefl-ibt-mock', SPEAKING_PRACTICE.id, 'games', 'brain-lounge', 'gep-isec'])
    edge(dest(id), 'supports', node('learning-area', 'practice', 'Practice'), 'src/lib/sitePages.ts:practice destinations');
  for (const id of ['resources', 'teacher-tools', 'lms-workspace', 'live-results']) edge(dest('teacher-command-center'), 'related-to', dest(id), 'public/teacher-command-center.html');
  return createUniverseGraph({ nodes: [...nodes.values()], edges });
}

/** Map only registered observed activities. Unknown IDs are deliberately not guessed. */
export function graphActivityRoute(graph: UniverseGraph, id: string | null): string | null {
  if (!id) return null;
  for (const kind of ['activity', 'lesson', 'assessment'] as const) {
    const routes = graph.outgoing(graphKey(kind, id), 'opens-at').map((e) => graph.get(e.to)?.id).filter((x): x is string => Boolean(x));
    const usable = routes.find((route) => route !== 'toefl-ibt-exam');
    if (usable) return usable;
  }
  return null;
}
export function graphActivitySkills(graph: UniverseGraph, id: string): string[] {
  return (['activity', 'lesson', 'assessment'] as const).flatMap((kind) => graph.outgoing(graphKey(kind, id)).filter((e) => e.relation === 'develops' || e.relation === 'measures').map((e) => graph.get(e.to)!.id));
}

/** Ephemeral projection: never persisted, never shared across scopes or used for authorization. */
export function projectLearnerGraph(graph: UniverseGraph, store: { getScope: () => string | null | undefined; getSnapshot: () => CoreMemorySnapshot }): UniverseGraph {
  const scope = store.getScope();
  const memory = store.getSnapshot();
  if (!scope || store.getScope() !== scope || memory.learning.persistence !== 'device-account') return graph;
  const user: GraphNode = { key: graphKey('user', scope), kind: 'user', id: scope, title: 'Current learner' };
  const edges: GraphEdge[] = [];
  const connect = (kind: NodeKind, id: string, relation: Relation) => {
    const to = graphKey(kind, id); if (graph.get(to)) edges.push({ from: user.key, relation, to, source: 'scoped core memory observation' });
  };
  for (const item of memory.learning.completedActivities ?? []) for (const kind of ['activity', 'lesson', 'assessment'] as const) connect(kind, item.id, 'completed');
  for (const id of memory.preferences.contentRevisited ?? []) connect('destination', id, 'visited');
  for (const item of memory.learning.achievements ?? []) connect('achievement', item.id, 'observed-achievement');
  for (const id of memory.learning.artifactsDiscovered ?? []) connect('artifact', id, 'discovered');
  return createUniverseGraph({ nodes: [...graph.nodes, user], edges: [...graph.edges, ...edges] });
}

/** A decision is a transient proposal, not a learner fact or an access grant. */
export function projectRecommendation(graph: UniverseGraph, target: string | null): UniverseGraph {
  if (!target || !graph.get(graphKey('destination', target))) return graph;
  const proposal: GraphNode = { key: graphKey('recommendation', 'current'), kind: 'recommendation', id: 'current', title: 'Current recommendation' };
  return createUniverseGraph({ nodes: [...graph.nodes, proposal], edges: [...graph.edges,
    { from: proposal.key, relation: 'suggests', to: graphKey('destination', target), source: 'ephemeral decision output' }] });
}
