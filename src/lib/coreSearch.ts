import { searchPages, type SearchHit } from './searchPages';
import { findPage, SITE_PAGES, TEACHER_COMMAND_CENTER_ROUTE, type SitePage } from './sitePages';

export const SPEAKING_PRACTICE = {
  id: 'toefl-speaking-practice', title: 'TOEFL iBT Speaking practice',
  path: './toefl-ibt/toeflspeaking-MIGRATED.html', sector: 'TOEFL World',
} as const;

const speakingPage: SitePage = {
  id: SPEAKING_PRACTICE.id, title: SPEAKING_PRACTICE.title,
  blurb: 'Open the dedicated speaking practice with prompts and local microphone recording.',
  group: 'tests', icon: 'graduation', kind: 'standalone',
};
const bridgePage: SitePage = {
  id: TEACHER_COMMAND_CENTER_ROUTE, title: 'Teacher Command Center',
  blurb: 'Visit the starship bridge for classroom operations and performance workspaces.',
  group: 'classroom', icon: 'activity', kind: 'standalone',
};
const khmerArchivePages = {
  hub: {
    id: 'khmer-history', title: 'Khmer History Archive',
    blurb: 'Explore Cambodia through five eras from Origins to Modern Cambodia with 3D reconstructions.',
    group: 'programs', icon: 'library', kind: 'standalone',
  },
  timeline: {
    id: 'khmer-time-archive', title: 'Khmer Time Archive',
    blurb: 'Interactive 5-era timeline chamber covering Origins, Early Kingdoms, Angkor, Middle Period, and Modern Cambodia.',
    group: 'programs', icon: 'book', kind: 'standalone',
  },
  origins: {
    id: 'khmer-origins-lab', title: 'Origins Data Lab',
    blurb: 'Tonlé Sap monsoon flood charts and a 10-site prehistoric Cambodian archaeological atlas.',
    group: 'programs', icon: 'grid', kind: 'standalone',
  },
  angkor: {
    id: 'angkor-wat-3d', title: 'Angkor Wat 3D Reconstruction',
    blurb: 'Inspect stepped sandstone prasat towers, bas-relief panels, devata carvings, and heritage markers in 3D.',
    group: 'programs', icon: 'wand', kind: 'standalone',
  },
  phnomPenh: {
    id: 'phnom-penh-3d', title: 'Phnom Penh 3D City Explorer',
    blurb: 'Navigate seven historic Chaktomuk landmarks with Time Layers, search, and guided city tour.',
    group: 'programs', icon: 'layout', kind: 'standalone',
  },
  flag: {
    id: 'cambodia-flag-3d', title: 'Cambodia 3D Flag Showcase',
    blurb: 'Cinematic slow-motion 3D silk Cambodian flag with procedural Angkor Wat emblem and interactive orbit.',
    group: 'programs', icon: 'wand', kind: 'standalone',
  },
  map3d: {
    id: 'cambodia-map-3d', title: 'Cambodia 3D Spatial Map',
    blurb: 'Interactive 3D topographic relief map of Cambodia with historical dates, rivers, provinces, and era layers.',
    group: 'programs', icon: 'grid', kind: 'standalone',
  },
} as const satisfies Record<string, SitePage>;

export const CORE_RECOMMENDATION_SCORE = 2000;
export const CORE_PROMPTS = ['Show me TOEFL speaking resources', 'Find my class results', 'Recommend a learning game'];
const ignore = new Set(['show', 'me', 'find', 'open', 'where', 'can', 'i', 'please', 'help', 'with', 'my', 'the', 'a', 'some', 'want', 'need', 'to', 'recommend', 'give', 'resources', 'for']);

/** Site navigation only. It never sends prompts out or invents content. */
export function searchCore(query: string): SearchHit[] {
  if (!query.trim()) return [];
  const words: string[] = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
  const has = (...choices: string[]) => choices.some((choice) => words.includes(choice));
  const curated: SitePage[] = [];
  function recommend(id: string) { const page = findPage(id); if (page) curated.push(page); }
  if (has('speaking', 'pronunciation', 'speak') && (has('toefl', 'ibt', 'practice') || words.length === 1)) {
    curated.push(speakingPage);
    recommend('toefl-ibt-mock');
  } else if (has('command', 'bridge') && has('teacher', 'classroom', 'center', 'centre', 'bridge')) {
    curated.push(bridgePage); recommend('live-results');
  } else if (has('results', 'performance', 'analytics', 'roster') && has('class', 'classroom', 'teacher', 'my', 'student')) {
    recommend('live-results');
  } else if (has('create', 'make', 'design', 'build') && has('worksheet', 'worksheets', 'poster', 'slides', 'handout')) {
    recommend('lms-workspace');
  } else if (has('classroom') && has('create', 'new', 'start')) {
    recommend('live-results');
  } else if (has('game', 'games', 'arcade') && has('learning', 'recommend', 'arcade', 'challenge')) {
    recommend(has('arcade') ? 'brain-lounge' : 'games');
    recommend(has('arcade') ? 'games' : 'brain-lounge');
  } else if (has('angkor', 'prasat', 'devata', 'bayon')) {
    curated.push(khmerArchivePages.angkor, khmerArchivePages.hub, khmerArchivePages.timeline);
  } else if (has('phnom', 'penh', 'chaktomuk')) {
    curated.push(khmerArchivePages.phnomPenh, khmerArchivePages.hub, khmerArchivePages.timeline);
  } else if (has('flag', 'emblem') && has('cambodia', 'cambodian', 'khmer', '3d', 'national')) {
    curated.push(khmerArchivePages.flag, khmerArchivePages.hub);
  } else if (has('map', 'terrain', 'spatial', 'topographic', 'geography', 'provinces') && has('cambodia', 'cambodian', 'khmer', '3d', 'angkor', 'mekong', 'archive')) {
    curated.push(khmerArchivePages.map3d, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('khmer', 'cambodian', 'funan', 'chenla', 'oudong') || (has('cambodia') && has('history', 'archive', 'origins', 'prehistoric', 'heritage', 'temple', '3d', 'timeline', 'flag', 'map'))) {
    curated.push(
      has('origins', 'prehistoric', 'monsoon', 'tonle') ? khmerArchivePages.origins : khmerArchivePages.hub,
      khmerArchivePages.timeline,
      khmerArchivePages.map3d,
      khmerArchivePages.angkor,
      khmerArchivePages.phnomPenh,
      khmerArchivePages.flag,
    );
  }
  const filtered = words.filter((word) => !ignore.has(word)).join(' ');
  const hits = searchPages(query);
  const more = (filtered && filtered !== query.trim().toLowerCase()) ? searchPages(filtered) : [];
  const all = [...curated.map((page) => ({ page, score: CORE_RECOMMENDATION_SCORE })), ...hits, ...more];
  const seen = new Set<string>();
  return all.filter(({ page }) => { if (seen.has(page.id)) return false; seen.add(page.id); return true; }).slice(0, 7);
}

export function corePathLabel(id: string): string | undefined {
  if (id === SPEAKING_PRACTICE.id || id.startsWith('toefl-')) return 'TOEFL World';
  if ([TEACHER_COMMAND_CENTER_ROUTE, 'live-results', 'lms-workspace', 'teacher-tools', 'daily-assessment'].includes(id)) return 'Teacher System';
  if (id === 'games' || id === 'brain-lounge') return 'Games Planet';
  if (id === 'library' || id === 'resources') return 'Knowledge Vault';
  if (id === 'interactive-demo') return 'AI Academy';
  if (id === 'kid-grades') return 'Student Universe';
  if (id === 'gep-isec') return 'Research Labs';
  if (id === 'event-horizon') return 'Deep Space';
  if (id === 'users-admin') return 'Teacher System';
  if (id === 'announcements' || id === 'news' || findPage(id)?.group === 'about') return 'Community Network';
  if (id === 'khmer-history' || id === 'khmer-time-archive' || id === 'khmer-origins-lab' || id === 'angkor-wat-3d' || id === 'phnom-penh-3d' || id === 'cambodia-flag-3d' || id === 'cambodia-map-3d') return 'Khmer History Archive';
}


export const ATLAS_SECTORS = ['Teacher System', 'Student Universe', 'AI Academy', 'TOEFL World', 'Research Labs', 'Knowledge Vault', 'Games Planet', 'Community Network', 'Deep Space'] as const;

export function atlasDestinations(admin = false): SitePage[] {
  return [...SITE_PAGES.filter((page) => admin || page.id !== 'users-admin'), bridgePage, speakingPage]
    .sort((a, b) => a.title.localeCompare(b.title));
}
