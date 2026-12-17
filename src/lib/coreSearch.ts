import {
  coreAdaptiveVocabulary,
  expandCoreTokens,
  normalizeCoreQuery,
  snapTokenToVocabulary,
} from './coreAdaptiveVocabulary';
import {
  getAllHighlights,
  getCoreVocabulary,
  matchFaq,
  searchKnowledgeItems,
} from './coreKnowledge';
import { searchPages, type SearchHit } from './searchPages';
import { findPage, KHMER_SUBJECT_PAGES, SITE_PAGES, TEACHER_COMMAND_CENTER_ROUTE, type SitePage } from './sitePages';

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
    blurb: 'Explore five historical chambers and nine focused learning threads, linked to existing maps, evidence, archives, and landmark exhibits.',
    group: 'programs', icon: 'library', kind: 'standalone',
  },
  timeline: {
    id: 'khmer-time-archive', title: 'Khmer Time Archive',
    blurb: 'Interactive archive with five historical chambers and nine focused learning threads, plus linked evidence, maps, and exhibits.',
    group: 'programs', icon: 'book', kind: 'standalone',
  },
  origins: {
    id: 'khmer-origins-lab', title: 'Origins Data Lab',
    blurb: 'Tonlé Sap monsoon flood charts and a 10-site prehistoric Cambodian archaeological atlas.',
    group: 'programs', icon: 'grid', kind: 'standalone',
  },
  preahVihear: {
    id: 'preah-vihear-3d', title: 'Preah Vihear: Sacred Mountain Journey',
    blurb: 'Ascend the 800-meter temple axis through sandstone sanctuaries to the Dângrêk escarpment and Cambodian horizon.',
    group: 'programs', icon: 'wand', kind: 'standalone',
  },
  royalPalace: {
    id: 'royal-palace', title: 'Royal Palace & Silver Pagoda',
    blurb: 'Explore the Royal Throne Hall, Moonlight Pavilion, and Silver Pagoda precinct in a bilingual 3D heritage exhibit.',
    group: 'programs', icon: 'wand', kind: 'standalone',
  },
  nationalMuseum: {
    id: 'national-museum-3d', title: 'National Museum of Cambodia — Living Digital Museum',
    blurb: 'Enter a 3D reconstruction of the National Museum quadrangle and Arrival Hall, with touch-friendly movement and Khmer heritage context.',
    group: 'programs', icon: 'wand', kind: 'standalone',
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
  watPhnom: {
    id: 'wat-phnom-3d', title: 'Wat Phnom 3D Exhibit',
    blurb: 'Climb the Naga stairway to explore Daun Penh’s 1372 hilltop sanctuary, 1926 Preah Vihear & Ponhea Yat stupa.',
    group: 'programs', icon: 'wand', kind: 'standalone',
  },
  independenceMonument: {
    id: 'independence-monument-3d', title: 'Independence Monument 3D',
    blurb: 'Inspect Vann Molyvann’s 37m lotus stupa with 100 seven-headed Nagas and glowing Victory Flame.',
    group: 'programs', icon: 'wand', kind: 'standalone',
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

/** Build a lookup for every standalone Khmer exhibit (auto-includes future KHMER_SUBJECT_PAGES entries). */
const extraPagesById: Readonly<Record<string, SitePage>> = (() => {
  const map: Record<string, SitePage> = {
    [SPEAKING_PRACTICE.id]: speakingPage,
    [TEACHER_COMMAND_CENTER_ROUTE]: bridgePage,
  };
  for (const page of Object.values(khmerArchivePages)) map[page.id] = page;
  for (const [id, spec] of Object.entries(KHMER_SUBJECT_PAGES)) {
    if (!map[id]) {
      map[id] = {
        id,
        title: spec.title,
        blurb: id === 'memory-archive'
          ? 'Historical records and remembrance resources for Cambodia 1975–1979.'
          : 'Interactive public exhibit in the Khmer History Archive.',
        group: 'programs',
        icon: 'library',
        kind: 'standalone',
      };
    }
  }
  return Object.freeze(map);
})();

export function findAnyCorePage(id: string): SitePage | undefined {
  return findPage(id) ?? (Object.prototype.hasOwnProperty.call(extraPagesById, id) ? extraPagesById[id] : undefined);
}

export const CORE_RECOMMENDATION_SCORE = 2000;
export const CORE_PROMPTS = ['Show me TOEFL speaking resources', 'Find my class results', 'Recommend a learning game'];
const ignore = new Set([
  'show', 'me', 'find', 'open', 'where', 'can', 'i', 'please', 'help', 'with', 'my',
  'the', 'a', 'an', 'some', 'want', 'need', 'to', 'recommend', 'give', 'resources', 'for',
  'take', 'go', 'bring', 'pull', 'up', 'play', 'see', 'tell', 'about', 'what', 'whats',
]);

export function isWhatsNewQuery(raw: string): boolean {
  const n = normalizeCoreQuery(raw);
  return /^(whats new|what is new|new features|new updates|recent updates|recent changes|latest updates|latest news|what changed|anything new|show me whats new|whats been added|recently added)\b/.test(n)
    || /\b(whats new|what is new|recently added|latest additions|new on cmc|recent changes|recent updates)\b/.test(n);
}

function highlightTargetRoute(href: string): string {
  if (href.startsWith('#library/')) return 'library';
  if (href.startsWith('#')) return href.slice(1).split('/')[0];
  if (href.includes('cambodia-map-3d.html')) return 'cambodia-map-3d';
  if (href.includes('cambodia-flag-3d.html')) return 'cambodia-flag-3d';
  if (href.includes('preah-vihear-3d.html')) return 'preah-vihear-3d';
  if (href.includes('royal-palace')) return 'royal-palace';
  if (href.includes('national-museum-3d.html')) return 'national-museum-3d';
  if (href.includes('angkor-wat-3d.html')) return 'angkor-wat-3d';
  if (href.includes('wat-phnom-3d.html')) return 'wat-phnom-3d';
  if (href.includes('independence-monument-3d.html')) return 'independence-monument-3d';
  if (href.includes('phnom-penh-3d.html')) return 'phnom-penh-3d';
  if (href.includes('origins-data-lab.html')) return 'khmer-origins-lab';
  if (href.includes('khmer-time-archive.html')) return 'khmer-time-archive';
  if (href.includes('cambodia-history.html')) return 'khmer-history';
  if (href.includes('syntax-clash') || href.includes('voice-quest') || href.includes('cryo-lockdown') || href.includes('reason-lab')) return 'games';
  return 'announcements';
}

/** Site navigation only. It never sends prompts out or invents content. */
export function searchCore(query: string): SearchHit[] {
  if (!query.trim()) return [];
  const normalized = normalizeCoreQuery(query);
  const isCambodiaMemoryQuery = /\b(khmer rouge|genocide|eccc|tuol sleng|s-?21|democratic kampuchea|memory archive)\b/.test(normalized);
  const vocab = getCoreVocabulary();
  const rawWords: string[] = normalized ? normalized.split(' ').filter(Boolean) : [];
  const words = rawWords.map((w) => snapTokenToVocabulary(w, vocab));
  if (!words.length) return [];

  const expanded = new Set(expandCoreTokens(words));
  const has = (...choices: string[]) => choices.some((choice) => words.includes(choice));
  const hasExpanded = (...choices: string[]) => choices.some((choice) => expanded.has(choice));

  const curated: SitePage[] = [];
  let strictCuratedOnly = false;
  function recommend(id: string) {
    const page = findAnyCorePage(id);
    if (page) curated.push(page);
  }

  if (isWhatsNewQuery(query)) {
    for (const h of getAllHighlights()) {
      recommend(highlightTargetRoute(h.href));
    }
    recommend('announcements');
    recommend('whats-live');
  } else if (has('speaking', 'pronunciation', 'speak') && (has('toefl', 'ibt', 'practice') || words.length === 1)) {
    curated.push(speakingPage);
    recommend('toefl-ibt-mock');
    strictCuratedOnly = true;
  } else if (has('command', 'bridge') && has('teacher', 'classroom', 'center', 'centre', 'bridge')) {
    curated.push(bridgePage);
    recommend('live-results');
  } else if (has('results', 'performance', 'analytics', 'roster', 'scores') && has('class', 'classroom', 'teacher', 'my', 'student', 'live')) {
    recommend('live-results');
    if (has('daily', 'attendance')) recommend('daily-assessment');
  } else if (has('create', 'make', 'design', 'build') && has('worksheet', 'worksheets', 'poster', 'posters', 'slide', 'slides', 'handout', 'handouts')) {
    recommend('lms-workspace');
  } else if (has('classroom') && has('create', 'new', 'start')) {
    recommend('live-results');
  } else if (has('dice', 'wheel', 'spinner', 'randomizer')) {
    recommend('teacher-tools');
  } else if (has('game', 'games', 'arcade') && has('learning', 'recommend', 'arcade', 'challenge', 'play', 'fun', 'vocabulary', 'grammar', 'reading', 'memory', 'logic', 'reflex', 'reflexes')) {
    recommend(has('arcade', 'memory', 'logic', 'reflex', 'reflexes') ? 'brain-lounge' : 'games');
    recommend(has('arcade', 'memory', 'logic', 'reflex', 'reflexes') ? 'games' : 'brain-lounge');
  } else if (isCambodiaMemoryQuery || has('rouge', 'genocide', 'eccc', 'tuol', 'sleng', 's21', 'kampuchea') || (has('memory') && has('archive', 'cambodia', 'khmer', '1975', '1979'))) {
    curated.push(findAnyCorePage('memory-archive')!, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('civilization', 'civilizations') && has('cambodia', 'cambodian', 'khmer')) {
    curated.push(khmerArchivePages.timeline, khmerArchivePages.origins, khmerArchivePages.map3d, khmerArchivePages.hub);
  } else if (has('independence') && has('political', 'change')) {
    curated.push(khmerArchivePages.timeline, khmerArchivePages.independenceMonument, khmerArchivePages.hub);
  } else if (has('post') && has('angkor')) {
    curated.push(khmerArchivePages.timeline, khmerArchivePages.hub, khmerArchivePages.map3d);
  } else if (has('french', 'colonial', 'protectorate') && has('cambodia', 'cambodian', 'khmer', 'history', 'archive', 'independence', 'protectorate')) {
    curated.push(khmerArchivePages.timeline, khmerArchivePages.hub, khmerArchivePages.phnomPenh);
  } else if (has('recovery', 'contemporary', 'peace') && has('cambodia', 'cambodian', 'khmer', 'history', 'archive', '1991', '1993')) {
    curated.push(khmerArchivePages.timeline, khmerArchivePages.hub, khmerArchivePages.map3d);
  } else if (has('preah', 'vihear', 'sikharesvara', 'dangrek', 'escarpment')) {
    curated.push(khmerArchivePages.preahVihear, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('angkor', 'prasat', 'devata', 'bayon', 'apsara', 'quincunx', 'baray', 'laterite', 'lidar', 'suryavarman', 'jayavarman', 'moat')) {
    curated.push(khmerArchivePages.angkor, khmerArchivePages.hub, khmerArchivePages.timeline);
  } else if ((has('wat') && has('phnom')) || has('daun', 'koki', 'ponhea')) {
    curated.push(khmerArchivePages.watPhnom, khmerArchivePages.phnomPenh, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('independence', 'ekareach', 'vimean', 'molyvann') || (has('vann') && has('molyvann', 'monument'))) {
    curated.push(khmerArchivePages.independenceMonument, khmerArchivePages.phnomPenh, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('royal') && has('palace', 'pagoda')) {
    curated.push(khmerArchivePages.royalPalace, khmerArchivePages.phnomPenh, khmerArchivePages.hub);
  } else if (has('museum') || (has('national') && has('khmer', 'cambodia'))) {
    curated.push(khmerArchivePages.nationalMuseum, khmerArchivePages.phnomPenh, khmerArchivePages.hub, khmerArchivePages.timeline);
  } else if (has('phnom', 'penh', 'chaktomuk') || (has('royal', 'central') && has('palace', 'market'))) {
    curated.push(khmerArchivePages.phnomPenh, khmerArchivePages.watPhnom, khmerArchivePages.independenceMonument, khmerArchivePages.hub, khmerArchivePages.timeline);
  } else if (has('flag', 'emblem', 'banner', 'silk') && has('cambodia', 'cambodian', 'khmer', '3d', 'national', 'flag')) {
    curated.push(khmerArchivePages.flag, khmerArchivePages.hub);
  } else if (has('map', 'terrain', 'spatial', 'topographic', 'geography', 'provinces', 'province', 'mekong', 'borders', 'elevation') && has('cambodia', 'cambodian', 'khmer', '3d', 'angkor', 'mekong', 'archive', 'map', 'spatial', 'terrain', 'province', 'provinces')) {
    curated.push(khmerArchivePages.map3d, khmerArchivePages.timeline, khmerArchivePages.hub);
  } else if (has('origins', 'prehistoric', 'monsoon', 'tonle', 'memot', 'krek', 'prohear', 'laang', 'spean', 'archaeology')) {
    curated.push(khmerArchivePages.origins, khmerArchivePages.timeline, khmerArchivePages.map3d, khmerArchivePages.hub);
  } else if (has('khmer', 'cambodian', 'funan', 'chenla', 'oudong', 'lovek') || (has('cambodia') && has('history', 'archive', 'origins', 'prehistoric', 'heritage', 'temple', 'temples', 'ruins', '3d', 'timeline', 'flag', 'map', 'eras'))) {
    curated.push(
      has('timeline', 'eras', 'chamber', 'funan', 'chenla', 'oudong', 'lovek') ? khmerArchivePages.timeline : khmerArchivePages.hub,
      khmerArchivePages.watPhnom,
      khmerArchivePages.independenceMonument,
      khmerArchivePages.timeline,
      khmerArchivePages.map3d,
      khmerArchivePages.angkor,
      khmerArchivePages.phnomPenh,
      khmerArchivePages.flag,
      khmerArchivePages.origins,
    );
  } else if (has('cost', 'price', 'pricing', 'free', 'paid', 'trial', 'subscription')) {
    recommend('pricing');
    recommend('faq');
  } else if (has('signup', 'register', 'join') && has('teacher', 'account', 'member')) {
    recommend('get-started');
  } else if (has('kid', 'grade') && words.some((w) => /^(5|6|7|8|9|10|11|12)$/.test(w))) {
    recommend('kid-grades');
    recommend('library');
  } else if (has('story', 'stories', 'novel', 'novels', 'ebook', 'ebooks', 'book', 'books', 'reader', 'readers') && words.length <= 3) {
    recommend('library');
  } else if (has('toefl') && has('planner', 'schedule', 'biweekly', 'itp', 'week')) {
    recommend('toefl-itp-planner');
  } else if (has('toefl') && has('mini', 'short', 'quick')) {
    recommend('toefl-mini-test');
  } else if (has('toefl') && has('junior', 'pack', 'packs', 'rubric')) {
    recommend('toefl-junior-assessments');
  } else if (has('toefl') && has('mock', 'full', 'exam', 'test')) {
    recommend('toefl-ibt-mock');
    recommend('toefl-mini-test');
  } else if (has('scholarship', 'scholarships', 'headline', 'headlines')) {
    recommend('news');
  } else if (has('calculator', 'marking') && hasExpanded('roi-calc', 'hours', 'marking', 'time')) {
    recommend('roi-calc');
  } else if (has('temple', 'temples', 'ruins')) {
    curated.push(khmerArchivePages.angkor, khmerArchivePages.hub);
  }

  const normalizedPhrase = words.join(' ');
  const filtered = words.filter((word) => !ignore.has(word)).join(' ');
  const hits = searchPages(query);
  const normHits = normalizedPhrase !== query.trim().toLowerCase() ? searchPages(normalizedPhrase) : [];
  const more = (filtered && filtered !== query.trim().toLowerCase() && filtered !== normalizedPhrase) ? searchPages(filtered) : [];

  // Dynamic self-adapting lookup across books, games, arcade cartridges, highlights, assessments, Kid materials & live announcements
  const knowledgeHits: SearchHit[] = [];
  if (!strictCuratedOnly) {
    const kMatches = searchKnowledgeItems(normalizedPhrase, 6);
    for (const m of kMatches) {
      const page = findAnyCorePage(m.item.routeId);
      if (page) knowledgeHits.push({ page, score: Math.min(1850, 720 + m.score) });
    }
    const faq = matchFaq(query);
    if (faq) {
      const page = findAnyCorePage(faq.routeId);
      if (page) knowledgeHits.push({ page, score: 690 });
      const faqPage = findPage('faq');
      if (faqPage && faq.routeId !== 'faq') knowledgeHits.push({ page: faqPage, score: 640 });
    }
  }

  // Merge scores per route & apply device-local learned boosts (without creating fake results for unmatched queries!)
  const merged = new Map<string, SearchHit>();
  const addHit = (hit: SearchHit) => {
    const prev = merged.get(hit.page.id);
    if (!prev || hit.score > prev.score) {
      merged.set(hit.page.id, { page: hit.page, score: hit.score, titleRange: prev?.titleRange ?? hit.titleRange });
    }
  };

  for (const page of curated) addHit({ page, score: CORE_RECOMMENDATION_SCORE });
  for (const hit of hits) addHit(hit);
  for (const hit of normHits) addHit(hit);
  for (const hit of more) addHit(hit);
  for (const hit of knowledgeHits) addHit(hit);

  // Adaptive vocabulary boosts: promote destinations the user previously chose for these words
  if (!strictCuratedOnly) {
    const boosts = coreAdaptiveVocabulary.boostsFor(query);
    for (const [routeId, bonus] of boosts.entries()) {
      const existing = merged.get(routeId);
      if (existing) {
        // Keep exact curated recommendation sentinel score distinct while breaking ties in favor of learned preference
        const nextScore = existing.score === CORE_RECOMMENDATION_SCORE ? CORE_RECOMMENDATION_SCORE : existing.score + bonus;
        merged.set(routeId, { ...existing, score: nextScore });
      } else if (bonus >= 270) {
        // After the user explicitly maps a custom phrase to a real destination 2+ times, remember it directly
        const page = findAnyCorePage(routeId);
        if (page) merged.set(routeId, { page, score: bonus });
      }
    }
  }

  // Preserve curated order first, then rank by highest score
  const curatedOrder = new Map<string, number>();
  curated.forEach((p, idx) => { if (!curatedOrder.has(p.id)) curatedOrder.set(p.id, idx); });

  return [...merged.values()]
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      const ca = curatedOrder.has(a.page.id) ? curatedOrder.get(a.page.id)! : 999;
      const cb = curatedOrder.has(b.page.id) ? curatedOrder.get(b.page.id)! : 999;
      if (ca !== cb) return ca - cb;
      return a.page.title.localeCompare(b.page.title);
    })
    .slice(0, 7);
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
  if (Object.prototype.hasOwnProperty.call(KHMER_SUBJECT_PAGES, id)) return 'Khmer History Archive';
}

export const ATLAS_SECTORS = ['Teacher System', 'Student Universe', 'AI Academy', 'TOEFL World', 'Research Labs', 'Knowledge Vault', 'Games Planet', 'Community Network', 'Deep Space'] as const;

export function atlasDestinations(admin = false): SitePage[] {
  return [...SITE_PAGES.filter((page) => admin || page.id !== 'users-admin'), bridgePage, speakingPage]
    .sort((a, b) => a.title.localeCompare(b.title));
}
