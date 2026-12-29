import { KHMER_SUBJECT_PAGES, SITE_PAGES, type SitePage } from './sitePages';

export interface WorldDestination {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly href: string;
  readonly kind: 'page' | 'link';
  readonly aliases: readonly string[];
  readonly targetBlank?: boolean;
}

export interface EducationalWorld {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  /** Existing, canonical page IDs or destination IDs; never a second route registry. */
  readonly destinationIds: readonly string[];
  readonly primaryDestinationId: string;
  readonly aliases: readonly string[];
}

const pageById = new Map(SITE_PAGES.map((page) => [page.id, page]));
const pageDestination = (page: SitePage): WorldDestination => Object.freeze({
  id: page.id,
  title: page.title,
  description: page.blurb,
  href: `#${page.id}`,
  kind: 'page',
  aliases: Object.freeze([page.group, ...(page.aliases ?? [])]),
});

const subjectDestinations = Object.entries(KHMER_SUBJECT_PAGES).map(([id, subject]) => Object.freeze({
  id,
  title: subject.title,
  description: 'A public destination in the existing Khmer History Archive collection.',
  href: subject.href,
  kind: 'link' as const,
  aliases: Object.freeze([id.replace(/-/g, ' '), 'Khmer history']),
}));

const scienceDestination: WorldDestination = Object.freeze({
  id: 'science',
  title: 'Science collection',
  description: 'Public science reading, the Helios Observatory, Nova3D Studio, and the Virtual Science Laboratory.',
  href: `${import.meta.env.BASE_URL}subjects/science.html`,
  kind: 'link',
  aliases: Object.freeze(['science', 'solar system', 'observatory', 'Nova3D']),
});

const scienceModules: readonly WorldDestination[] = Object.freeze([
  Object.freeze({
    id: 'solar-system-observatory', title: 'Helios Solar System Observatory',
    description: 'Interactive 3D model to inspect the Sun and planets, compare worlds, and explore orbital motion.',
    href: `${import.meta.env.BASE_URL}subjects/solar-system-observatory.html`, kind: 'link', targetBlank: true,
    aliases: Object.freeze(['solar system', 'Helios Observatory', 'space science']),
  }),
  Object.freeze({
    id: 'nova3d-studio', title: 'Nova3D Parametric Studio',
    description: 'Interactive model studio for engineering and physics models, materials, lighting, wireframes, and OBJ export.',
    href: `${import.meta.env.BASE_URL}subjects/science.html#studio-3d`, kind: 'link',
    aliases: Object.freeze(['Nova3D', '3D Studio', 'parametric studio']),
  }),
  Object.freeze({
    id: 'virtual-science-laboratory', title: 'Virtual Science Laboratory',
    description: 'Walk through a 3D lab, inspect equipment, explore safe simulations, use a virtual microscope, and keep a learning journal.',
    href: `${import.meta.env.BASE_URL}subjects/virtual-science-laboratory.html`, kind: 'link',
    aliases: Object.freeze(['virtual science lab', 'virtual laboratory', '3D laboratory', 'microscope']),
  }),
  Object.freeze({
    id: 'photosynthesis-lab', title: 'Photosynthesis Live 3D Laboratory',
    description: 'Step inside a living plant in 3D. Adjust light, carbon dioxide, temperature and water, and watch photosynthesis respond in real time.',
    href: `${import.meta.env.BASE_URL}subjects/photosynthesis-lab.html`, kind: 'link',
    aliases: Object.freeze(['photosynthesis', 'photosynthesis lab', 'biology lab', 'plant lab', 'greenhouse']),
  }),
]);

const destinationById = new Map<string, WorldDestination>([
  ...[...pageById.values()].map((page) => [page.id, pageDestination(page)] as const),
  ...subjectDestinations.map((destination) => [destination.id, destination] as const),
  [scienceDestination.id, scienceDestination],
  ...scienceModules.map((destination) => [destination.id, destination] as const),
]);

/**
 * Phase 4's lightweight organization layer. Every entry points at an existing
 * site page, public archive destination, or the already-linked science collection.
 */
export const EDUCATIONAL_WORLDS: readonly EducationalWorld[] = Object.freeze([
  Object.freeze({
    id: 'khmer-heritage', title: 'Khmer Heritage',
    summary: 'Cambodian history, heritage sites, cultural landmarks, and archive resources.',
    destinationIds: Object.freeze(subjectDestinations.map(({ id }) => id)),
    primaryDestinationId: 'khmer-history', aliases: Object.freeze(['Cambodian history', 'Khmer history world']),
  }),
  Object.freeze({
    id: 'science-discovery', title: 'Science & Discovery',
    summary: 'Science reading and interactive exploration already available in the public Science collection.',
    destinationIds: Object.freeze(['science', ...scienceModules.map(({ id }) => id)]), primaryDestinationId: 'science',
    aliases: Object.freeze(['science world', 'discovery world']),
  }),
  Object.freeze({
    id: 'english-literacy', title: 'English & Literacy',
    summary: 'Existing English pathways, assessments, practice, and reading destinations.',
    destinationIds: Object.freeze(['toefl-ibt-mock', 'toefl-junior-assessments', 'toefl-itp-planner', 'kid-grades', 'gep-isec', 'library', 'resources']),
    primaryDestinationId: 'library', aliases: Object.freeze(['English world', 'literacy world', 'reading world']),
  }),
  Object.freeze({
    id: 'games-practice', title: 'Games & Practice',
    summary: 'Interactive practice destinations already listed in the site catalog.',
    destinationIds: Object.freeze(['games', 'brain-lounge', 'toefl-mini-test', 'daily-assessment']),
    primaryDestinationId: 'games', aliases: Object.freeze(['games world', 'practice world']),
  }),
  Object.freeze({
    id: 'teaching-classroom', title: 'Teaching & Classroom',
    summary: 'Existing teacher resources, classroom tools, and teaching workflows.',
    destinationIds: Object.freeze(['teacher-tools', 'lms-workspace', 'live-results', 'interactive-demo']),
    primaryDestinationId: 'teacher-tools', aliases: Object.freeze(['classroom world', 'teaching world']),
  }),
]);

export function getWorldDestination(id: string): WorldDestination | undefined {
  return destinationById.get(id);
}

export function getWorldPrimaryDestination(worldId: string): WorldDestination | undefined {
  const world = EDUCATIONAL_WORLDS.find(({ id }) => id === worldId);
  return world ? getWorldDestination(world.primaryDestinationId) : undefined;
}

export function getWorldDestinations(world: EducationalWorld): readonly WorldDestination[] {
  return world.destinationIds
    .map((id) => getWorldDestination(id))
    .filter((destination): destination is WorldDestination => Boolean(destination));
}

/** Exposed for tests: every page reference resolves back to the authoritative page map. */
export function getWorldSitePage(id: string): SitePage | undefined {
  return pageById.get(id);
}
