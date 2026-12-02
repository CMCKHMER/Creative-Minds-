import { LEARNING_GAMES } from '../data/learningGames';
import { MINI_MOCK_SKILLS } from '../data/miniMockTest';
import { atlasDestinations, corePathLabel, SPEAKING_PRACTICE } from './coreSearch';
import { HORIZON_GATES } from './eventHorizon';

const exam = 'toefl-ibt-exam';
export const practiceSkills: Readonly<Record<string, readonly string[]>> = Object.freeze(Object.fromEntries([
  ...LEARNING_GAMES.map(({ id, skill }) => [`game:${id}`, [skill.toLowerCase()]]),
  ['toefl-ibt-reading', ['reading']], ['toefl-ibt-listening', ['listening']],
  ['toefl-ibt-writing', ['writing']], ['toefl-ibt-speaking', ['speaking']],
  [SPEAKING_PRACTICE.id, ['speaking']],
]));

const pages = atlasDestinations(true);
const destinations = new Set(['home', exam, ...pages.map(({ id }) => id), ...HORIZON_GATES.map(({ id }) => `horizon-${id}`)]);
export const knownDestination = (id: string) => destinations.has(id);
export const knownRoute = (id: string) => id !== 'home' && knownDestination(id) && !id.startsWith('horizon-');
export function memoryPathway(id: string) {
  if (id.startsWith('horizon-')) return 'Deep Space';
  if (id === exam) return 'TOEFL World';
  return corePathLabel(id) ?? null;
}

interface GalaxyCatalog {
  surveyKey: string;
  makeSurvey: (storage: Storage) => { nextSignal: () => string | undefined; revealed: (id: string) => boolean };
  worlds: readonly { route: string; name: string; detail?: string; ring?: string; signal?: string; gate?: string; expedition?: boolean }[];
  artifacts: readonly { id: string; world: string; name: string; destination: string }[];
  collectibles: readonly { id: string; name: string }[];
}
declare global { interface Window { CMCGalaxy?: GalaxyCatalog } }

/** Public catalog facts, not a list of routes an individual is allowed to enter. */
export function readUniverseMemory(galaxy = typeof window === 'undefined' ? undefined : window.CMCGalaxy) {
  const worldMap = new Map(galaxy?.worlds.map((world) => [world.route, world]));
  const routes = [...pages, { id: exam, title: 'TOEFL iBT exam', blurb: 'The standalone four-section exam.', badge: undefined }];
  const catalog = routes.map(({ id, title, blurb, badge }) => {
    const world = worldMap.get(id);
    const pathway = memoryPathway(id);
    const artifacts = galaxy?.artifacts.filter((item) => item.world === id) ?? [];
    const clearance = world?.gate ?? badge?.toLowerCase();
    const requirements = [
      ...(world?.signal ? [{ type: 'survey', id: world.signal }] : []),
      ...(clearance ? [{ type: 'clearance', id: clearance }] : []),
      ...([exam, SPEAKING_PRACTICE.id, 'toefl-ibt-mock'].includes(id) ? [{ type: 'account', id: 'verified-cmc' }] : []),
    ];
    const activities = id === 'games' ? LEARNING_GAMES.map((game) => ({ id: `game:${game.id}`, title: game.title, skills: practiceSkills[`game:${game.id}`] }))
      : id === exam || id === 'toefl-ibt-mock' ? Object.keys(practiceSkills).filter((key) => key.startsWith('toefl-ibt-')).map((key) => ({ id: key, title: practiceSkills[key][0], skills: practiceSkills[key] }))
      : id === 'toefl-mini-test' ? [{ id, title, skills: MINI_MOCK_SKILLS.map((skill) => skill.toLowerCase()) }]
      : id === SPEAKING_PRACTICE.id ? [{ id, title, skills: practiceSkills[id] }]
      : id === 'library' ? [{ id, title: 'Interactive reader workbooks', skills: ['reading'] }] : null;
    return {
      id, title, description: blurb, pathway, world: world?.name ?? null, worldDescription: world?.detail ?? null, ring: world?.ring ?? null,
      requirements: requirements.length ? requirements : null,
      connectedDestinations: [...new Set([...routes.filter((route) => route.id !== id && pathway && memoryPathway(route.id) === pathway).map((route) => route.id), ...artifacts.map((item) => item.destination).filter((route) => route !== id)])],
      activities,
    };
  });
  return {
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

export function knownArtifact(id: string) {
  return typeof window !== 'undefined' && Boolean(window.CMCGalaxy?.artifacts.some((item) => item.id === id) || window.CMCGalaxy?.collectibles.some((item) => item.id === id));
}
