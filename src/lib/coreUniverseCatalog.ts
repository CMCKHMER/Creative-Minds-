import { atlasDestinations } from './coreSearch';
import { HORIZON_GATES } from './eventHorizon';
import { memoryPathway } from './coreMemoryCatalog';
import { buildUniverseGraph, graphKey, graphActivitySkills, type UniverseGraph } from './universeGraph';

const exam = 'toefl-ibt-exam';
const pages = atlasDestinations(true);

interface GalaxyCatalog {
  surveyKey: string;
  makeSurvey: (storage: Storage) => { nextSignal: () => string | undefined; revealed: (id: string) => boolean };
  worlds: readonly { route: string; name: string; detail?: string; ring?: string; signal?: string; gate?: string; expedition?: boolean }[];
  artifacts: readonly { id: string; world: string; name: string; destination: string }[];
  collectibles: readonly { id: string; name: string }[];
}
declare global { interface Window { CMCGalaxy?: GalaxyCatalog } }

let cachedGalaxy: GalaxyCatalog | undefined;
let cachedGraph: UniverseGraph | undefined;
export function universeGraph(galaxy = typeof window === 'undefined' ? undefined : window.CMCGalaxy): UniverseGraph {
  if (!cachedGraph || cachedGalaxy !== galaxy) { cachedGalaxy = galaxy; cachedGraph = buildUniverseGraph(galaxy); }
  return cachedGraph;
}

function createUniverseMemory(galaxy: GalaxyCatalog | undefined, graph: UniverseGraph) {
  const worldMap = new Map(galaxy?.worlds.map((world) => [world.route, world]));
  const routes = [...pages, { id: exam, title: 'TOEFL iBT exam', blurb: 'The standalone four-section exam.', badge: undefined }];
  const catalog = routes.map(({ id, title, blurb }) => {
    const world = worldMap.get(id);
    const pathway = memoryPathway(id);
    const requirements = graph.outgoing(graphKey('destination', id), 'requires').flatMap(({ to }) => {
      const value = graph.get(to)?.id ?? ''; const split = value.indexOf(':');
      if (split < 0 || value.startsWith('horizon:')) return [];
      return [{ type: value.slice(0, split), id: value.slice(split + 1) }];
    });
    const activityNodes = graph.outgoing(graphKey('destination', id), 'contains')
      .map(({ to }) => graph.get(to)).filter((item) => item && (item.kind === 'activity' || item.kind === 'lesson' || item.kind === 'assessment'));
    const activities = activityNodes.length ? activityNodes.map((item) => ({ id: item!.id, title: item!.title, skills: graphActivitySkills(graph, item!.id) })) : null;
    return {
      id, title, description: blurb, pathway, world: world?.name ?? null, worldDescription: world?.detail ?? null, ring: world?.ring ?? null,
      requirements: requirements.length ? requirements : null,
      connectedDestinations: [...new Set(graph.outgoing(graphKey('destination', id), 'related-to').map(({ to }) => graph.get(to)!.id))],
      activities,
    };
  });
  return {
    graph,
    destinations: catalog,
    worlds: (galaxy?.worlds ?? []).map((world) => {
      const spec = catalog.find((destination) => destination.id === world.route);
      const related = catalog.filter((destination) => spec?.pathway && destination.pathway === spec.pathway);
      const skills = [...new Set(related.flatMap((destination) => destination.activities?.flatMap((activity) => [...activity.skills]) ?? []))];
      return { id: world.route, name: world.name, description: world.detail ?? null, ring: world.ring ?? null,
        destination: world.route, skills: skills.length ? skills : null, requirements: spec?.requirements ?? null,
        connectedDestinations: spec?.connectedDestinations ?? [] };
    }),
    expedition: HORIZON_GATES.map(({ id, name, days, active, missions, destinations }) => ({ id, name, days, active, missions, destinations })),
    sealedSignals: [{ id: 'dark-matter-planet', title: 'Dark Matter Planet', route: null, unlockRequirements: null }],
  };
}

// Static catalog only. Never cache learner state, current access or survey progress.
let catalogGraph: UniverseGraph | undefined;
let catalogCache: ReturnType<typeof createUniverseMemory> | undefined;
function freezeCatalog(value: unknown): void {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return;
  for (const child of Object.values(value)) freezeCatalog(child);
  Object.freeze(value);
}
/** Public catalog facts, not a list of routes an individual is allowed to enter. */
export function readUniverseMemory(galaxy = typeof window === 'undefined' ? undefined : window.CMCGalaxy) {
  const graph = universeGraph(galaxy);
  if (!catalogCache || catalogGraph !== graph) {
    catalogCache = createUniverseMemory(galaxy, graph);
    freezeCatalog(catalogCache);
    catalogGraph = graph;
  }
  return catalogCache;
}

