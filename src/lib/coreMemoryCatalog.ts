import { atlasDestinations, corePathLabel, SPEAKING_PRACTICE } from './coreSearch';
import { HORIZON_GATES } from './eventHorizon';
import { LEARNING_GAMES } from '../data/learningGames';

// These route identifiers are intentionally lightweight. Core memory needs
// them to validate local observations, but does not need to build the full
// recommendation graph (including all workbook activity content) at startup.
const exam = 'toefl-ibt-exam';
const pages = atlasDestinations(true);
const destinations = new Set(['home', exam, ...pages.map(({ id }) => id), ...HORIZON_GATES.map(({ id }) => `horizon-${id}`)]);

export const knownDestination = (id: string) => destinations.has(id);
export const knownRoute = (id: string) => id !== 'home' && knownDestination(id) && !id.startsWith('horizon-');

export function memoryPathway(id: string) {
  if (id.startsWith('horizon-')) return 'Deep Space';
  if (id === exam) return 'TOEFL World';
  return corePathLabel(id) ?? null;
}

// Core memory only needs skill tags for completion signals. Keep this compact
// index separate from the full universe graph, which is loaded only by the
// recommendation palette or a deliberate Core route-decision request.
const practiceSkillRows: [string, readonly string[]][] = [
  ...LEARNING_GAMES.map((game) => [`game:${game.id}`, [game.skill.toLowerCase()]] as [string, readonly string[]]),
  [SPEAKING_PRACTICE.id, ['speaking']],
  ['toefl-ibt-reading', ['reading']],
  ['toefl-ibt-listening', ['listening']],
  ['toefl-ibt-speaking', ['speaking']],
  ['toefl-ibt-writing', ['writing']],
];
export const practiceSkills: Readonly<Record<string, readonly string[]>> = Object.freeze(Object.fromEntries(
  practiceSkillRows.map(([id, skills]) => [id, Object.freeze([...skills])]),
));

export function knownArtifact(id: string) {
  return typeof window !== 'undefined' && Boolean(
    window.CMCGalaxy?.artifacts.some((item) => item.id === id)
    || window.CMCGalaxy?.collectibles.some((item) => item.id === id),
  );
}
