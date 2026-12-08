// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { afterEach, describe, expect, it } from 'vitest';
import { KID_GRADE_RESOURCES } from '../data/kidGradeResources';
import { LEARNING_GAMES } from '../data/learningGames';
import { ANNOUNCEMENTS_SYNC_EVENT, UNIVERSE_STATS_SYNC_EVENT } from '../lib/spotlightFeed';
import {
  coreAdaptiveVocabulary,
  createAdaptiveVocabulary,
  normalizeCoreQuery,
  snapTokenToVocabulary,
} from '../lib/coreAdaptiveVocabulary';
import {
  buildSphereCatalogSyncPayload,
  connectCoreKnowledge,
  detectFreshCatalogUpdates,
  getAdaptiveCorePrompts,
  getAllKnowledgeItems,
  getCoreVocabulary,
  getKnowledgeCounts,
  registerRuntimeHighlights,
  resetLiveCoreKnowledge,
  searchKnowledgeItems,
  setLiveAnnouncements,
  setLiveUniverseStats,
} from '../lib/coreKnowledge';
import { searchCore } from '../lib/coreSearch';
import { coreSpokenReply } from '../lib/coreSpokenReply';
import { selectNaturalEnglishVoice } from '../lib/coreVoiceSelector';
import { KHMER_SUBJECT_PAGES } from '../lib/sitePages';

interface DialogueApi {
  resolve: (dest: { name: string; route: string; gate?: string; sealed?: boolean; expedition?: boolean }, state: Record<string, unknown>) => { status: string; message: string; action: string };
  syncCatalog: (payload: Record<string, unknown>) => boolean;
  isApprovedLine: (route: string, text: string) => boolean;
  describeSection: (section: { id?: string; name: string; tag?: string; modules?: unknown[] }) => string;
  describeFreshUpdate: () => string | null;
  getCatalogStats: () => Record<string, unknown> | null;
}

interface SpeechApi {
  pickNaturalEnglishVoice: (voices: Array<Partial<SpeechSynthesisVoice>>) => Partial<SpeechSynthesisVoice> | null;
}

function loadDialogueModule(): DialogueApi {
  const code = readFileSync(resolve(process.cwd(), 'public/assets/js/cmc-core-dialogue.js'), 'utf8');
  const win: Record<string, unknown> = {};
  win.window = win;
  vm.runInNewContext(code, win);
  return win.CMCCoreDialogue as DialogueApi;
}

function loadSpeechModule(): SpeechApi {
  const code = readFileSync(resolve(process.cwd(), 'public/assets/js/cmc-core-speech.js'), 'utf8');
  const win: Record<string, unknown> = {};
  win.window = win;
  vm.runInNewContext(code, win);
  return win.CMCCoreSpeech as SpeechApi;
}

function makeMemoryStorage(): Storage {
  const data = new Map<string, string>();
  return {
    get length() { return data.size; },
    clear() { data.clear(); },
    getItem(k: string) { return data.get(k) ?? null; },
    key(i: number) { return [...data.keys()][i] ?? null; },
    removeItem(k: string) { data.delete(k); },
    setItem(k: string, v: string) { data.set(k, String(v)); },
  };
}

afterEach(() => {
  resetLiveCoreKnowledge();
  coreAdaptiveVocabulary.setScope(null);
  coreAdaptiveVocabulary.reset();
});

describe('coreKnowledge self-updating catalog index', () => {
  it('auto-indexes pages, Khmer 3D explorers, games, books, assessments, and never exposes unshared teacher items', () => {
    const counts = getKnowledgeCounts();
    expect(counts.pages).toBeGreaterThanOrEqual(25);
    expect(counts.khmerExplorers).toBe(Object.keys(KHMER_SUBJECT_PAGES).length);
    expect(counts.learningGames).toBe(LEARNING_GAMES.length);
    expect(counts.arcadeGames).toBeGreaterThanOrEqual(1);
    expect(counts.books).toBeGreaterThanOrEqual(10);
    expect(counts.assessments).toBeGreaterThanOrEqual(1);

    const hiddenTitles = Object.values(KID_GRADE_RESOURCES)
      .flatMap((grade) => grade.materials)
      .filter((m) => m.hideUntilShared)
      .map((m) => m.title.toLowerCase());
    const indexedTitles = new Set(getAllKnowledgeItems().map((item) => item.title.toLowerCase()));
    for (const title of hiddenTitles) {
      expect(indexedTitles.has(title)).toBe(false);
    }

    const payload = buildSphereCatalogSyncPayload();
    expect(payload.routes['users-admin']).toBeUndefined();
    expect(payload.routes['cambodia-map-3d']).toBeDefined();
    expect(payload.routes['angkor-wat-3d']).toBeDefined();
  });

  it('reacts automatically to live announcements, universe stats, and runtime highlights', () => {
    const disconnect = connectCoreKnowledge();
    try {
      window.dispatchEvent(new CustomEvent(ANNOUNCEMENTS_SYNC_EVENT, {
        detail: [{ id: 'ann-99', title: 'Term 3 Khmer Robotics Exhibition', pinned: true, createdAt: Date.parse('2026-12-06T00:00:00Z') }],
      }));
      window.dispatchEvent(new CustomEvent(UNIVERSE_STATS_SYNC_EVENT, {
        detail: { drillsToday: 42, drillsThisWeek: 215 },
      }));

      const annHits = searchKnowledgeItems('Khmer Robotics Exhibition');
      expect(annHits[0]?.item.routeId).toBe('announcements');
      expect(coreSpokenReply('how many drills today', false)).toContain('42 drills logged today');
      expect(coreSpokenReply("what's new on CMC?", false)).toContain('Term 3 Khmer Robotics Exhibition');
    } finally {
      disconnect();
    }
  });

  it('seeds seen-catalog baseline on first visit and flags only newly added items on return visits', () => {
    const store = makeMemoryStorage();
    expect(detectFreshCatalogUpdates(store)).toEqual([]);

    registerRuntimeHighlights([{
      id: 'new-bayon-3d',
      badge: 'NEW',
      title: 'Bayon Faces 3D',
      summary: 'Inspect carved stone faces of Angkor Thom.',
      href: './subjects/angkor-wat-3d.html',
      accent: 'amber',
    }]);

    expect(detectFreshCatalogUpdates(store)).toContain('Bayon Faces 3D');
    expect(detectFreshCatalogUpdates(store)).toEqual([]);
  });

  it('builds adaptive prompt suggestions that always offer what is new', () => {
    const prompts = getAdaptiveCorePrompts();
    expect(prompts.some((p) => /what's new/i.test(p))).toBe(true);
    expect(prompts.length).toBeGreaterThanOrEqual(3);
  });
});

describe('coreAdaptiveVocabulary phonetic tolerance & scoped learning', () => {
  it('normalizes common speech-recognition slips and Khmer-English greetings', () => {
    expect(normalizeCoreQuery('toful speaking')).toBe('toefl speaking');
    expect(normalizeCoreQuery('Open Anchor What 3D')).toBe('open angkor wat 3d');
    expect(normalizeCoreQuery('Nom Pen landmarks')).toBe('phnom penh landmarks');
    expect(normalizeCoreQuery('Sousdey!')).toBe('hello');
    expect(normalizeCoreQuery('Choum reap suor')).toBe('hello');
  });

  it('snaps minor spelling slips to known catalog words without hallucinating gibberish', () => {
    const vocab = getCoreVocabulary();
    expect(snapTokenToVocabulary('libary', vocab)).toBe('library');
    expect(snapTokenToVocabulary('zzzzunknown', vocab)).toBe('zzzzunknown');
    expect(snapTokenToVocabulary('pulsars', vocab)).toBe('pulsars');
  });

  it('isolates learned phrasing between guest and signed-in accounts and skips admin routes', () => {
    const buckets = new Map<string, unknown>();
    const bucketKey = (scope: string | null | undefined) => (scope === null ? 'guest' : scope ?? 'none');
    const vocab = createAdaptiveVocabulary({
      read: (scope) => buckets.get(bucketKey(scope)) ?? null,
      write: (scope, value) => {
        if (value === null) buckets.delete(bucketKey(scope));
        else buckets.set(bucketKey(scope), value);
      },
    });

    vocab.setScope(null);
    vocab.learn('my Friday phonics pack', 'kid-grades');
    vocab.learn('my Friday phonics pack', 'kid-grades');
    vocab.learn('secret staff list', 'users-admin');
    expect(vocab.boostsFor('phonics pack').get('kid-grades')).toBeGreaterThanOrEqual(270);
    expect(vocab.boostsFor('secret staff list').get('users-admin')).toBeUndefined();

    // Switching to a signed-in teacher starts clean with zero guest leakage.
    vocab.setScope('firebase:teacher-a');
    expect(vocab.boostsFor('phonics pack').size).toBe(0);
    vocab.learn('morning warmups', 'teacher-tools');
    expect(vocab.boostsFor('morning warmups').get('teacher-tools')).toBeGreaterThan(0);

    // Switching to a second teacher isolates local storage cleanly too.
    vocab.setScope('firebase:teacher-b');
    expect(vocab.boostsFor('morning warmups').size).toBe(0);
  });
});

describe('coreSearch & coreSpokenReply natural communication', () => {
  it('resolves ASR-misheard queries and deep catalog items without false positives', () => {
    expect(searchCore('open anchor what 3d')[0]?.page.id).toBe('angkor-wat-3d');
    expect(searchCore('nom pen landmarks')[0]?.page.id).toBe('phnom-penh-3d');
    expect(searchCore('toful mini mock')[0]?.page.id).toBe('toefl-mini-test');
    expect(searchCore('Affix Architect')[0]?.page.id).toBe('games');
    expect(searchCore("what's new on CMC?").some((h) => h.page.id === 'cambodia-map-3d')).toBe(true);
    expect(searchCore('Psychology of pulsars')).toEqual([]);
    expect(searchCore('quantum tacos')).toEqual([]);
  });

  it('answers greetings, thanks, capabilities, inventory, updates, and follow-ups naturally', () => {
    expect(coreSpokenReply('library', false)).toBe(coreSpokenReply('library', false));
    expect(coreSpokenReply('Sousdey', false)).toMatch(/hello/i);
    expect(coreSpokenReply('thanks', false)).toMatch(/welcome/i);
    expect(coreSpokenReply('goodbye', false)).toMatch(/next time/i);
    expect(coreSpokenReply('what can you do?', false)).toMatch(/Khmer 3D explorers.*books.*games/i);
    expect(coreSpokenReply('how many books are in the library?', false)).toMatch(/Reading room currently holds \d+ books/i);
    expect(coreSpokenReply('how many games are there?', false)).toMatch(/learning games.*Brain Lounge/i);
    expect(coreSpokenReply('zzzzunknown', false)).toMatch(/could not find that in the CMC catalog/i);

    setLiveAnnouncements([{ id: 'a1', title: 'Parent Open House Friday', pinned: false, createdAt: Date.parse('2026-12-05T00:00:00Z') }]);
    expect(coreSpokenReply("what's new?", false)).toContain('Parent Open House Friday');
    expect(coreSpokenReply("what's new?", false, { freshUpdates: ['Cambodia 3D Spatial Map'] })).toContain('Since your last visit, Cambodia 3D Spatial Map was added');

    const prevHits = searchCore('Angkor Wat 3D').map((h) => h.page);
    expect(coreSpokenReply('tell me more', false, { turnIndex: 1, previousHits: prevHits })).toContain('Angkor Wat 3D Reconstruction');
    expect(coreSpokenReply('what else?', false, { turnIndex: 2, previousHits: prevHits })).toContain('Khmer History Archive');
    expect(coreSpokenReply('open it', false, { turnIndex: 3, previousHits: prevHits })).toMatch(/can't navigate automatically/i);
  });

  it('keeps turn variation natural on repeated queries while matching 2-arg output on turn 0', () => {
    const base = coreSpokenReply('library', false);
    expect(coreSpokenReply('library', false, { turnIndex: 0 })).toBe(base);
    expect(coreSpokenReply('library', false, { turnIndex: 1 })).not.toBe(base);
  });

  it('names specific games and library books inside their destination replies', () => {
    const gameReply = coreSpokenReply('Affix Architect', false);
    expect(gameReply).toContain('Affix Architect');
    expect(gameReply).toContain('Learning games');
    expect(gameReply.length).toBeLessThanOrEqual(200);

    setLiveUniverseStats(null);
    expect(coreSpokenReply('how many drills today', false)).toMatch(/have not synced yet/i);
  });
});

describe('natural English voice selection', () => {
  it('prefers natural local English voices over robotic voices and non-English entries', () => {
    const voices = [
      { name: 'French Default', lang: 'fr-FR', localService: true, default: true, voiceURI: 'fr' },
      { name: 'eSpeak English', lang: 'en-US', localService: true, default: false, voiceURI: 'espeak' },
      { name: 'Microsoft Aria Online (Natural)', lang: 'en-US', localService: false, default: false, voiceURI: 'aria' },
      { name: 'Ava (Enhanced)', lang: 'en-US', localService: true, default: false, voiceURI: 'ava-enhanced' },
    ] as SpeechSynthesisVoice[];

    expect(selectNaturalEnglishVoice(voices)?.name).toBe('Ava (Enhanced)');
    expect(selectNaturalEnglishVoice([])).toBeNull();

    const speech = loadSpeechModule();
    expect(speech.pickNaturalEnglishVoice(voices)?.name).toBe('Ava (Enhanced)');
    expect(speech.pickNaturalEnglishVoice([])).toBeNull();
  });
});

describe('cmc-core-dialogue dynamic adaptation & safety', () => {
  it('speaks natural lines for Khmer 3D routes, varies repeat visits, and adapts to synced routes', () => {
    const dialogue = loadDialogueModule();
    const mapCue = dialogue.resolve({ name: 'Cambodia 3D Map', route: 'cambodia-map-3d' }, { mode: 'enter' });
    expect(mapCue.message).toMatch(/3D relief.*rivers/i);
    expect(dialogue.isApprovedLine('cambodia-map-3d', mapCue.message)).toBe(true);

    const mapRepeat = dialogue.resolve({ name: 'Cambodia 3D Map', route: 'cambodia-map-3d' }, { mode: 'enter', visitCount: 2 });
    expect(mapRepeat.message).not.toBe(mapCue.message);
    expect(dialogue.isApprovedLine('cambodia-map-3d', mapRepeat.message)).toBe(true);

    // Gated clearance lines are never approved for automatic aloud speech
    expect(dialogue.isApprovedLine('lms-workspace', 'Teacher clearance confirmed. The Studio is ready.')).toBe(false);
    expect(dialogue.isApprovedLine('toefl-mini-test', 'Member access confirmed. The timed practice set is available.')).toBe(false);

    // Syncing a future route automatically upgrades resolve() + isApprovedLine() while blocking admin & proto keys
    dialogue.syncCatalog({
      routes: {
        'khmer-sculpture-3d': { title: 'Khmer Sculpture 3D', line: 'Inspect Banteay Srei sandstone lintels in 3D.' },
        'users-admin': { title: 'Admin', line: 'Should be ignored.' },
        'lms-workspace': { title: 'Studio', line: 'Should be ignored.' },
        '__proto__': { title: 'Bad', line: 'Should be ignored.' },
      },
      freshUpdates: ['Cambodia 3D Spatial Map'],
      counts: { pages: 27, khmerExplorers: 8, learningGames: 10, arcadeGames: 5, books: 20, assessments: 4, highlights: 15, announcements: 2 },
      announcementTitle: 'National Reading Week Starts Monday',
    });

    const syncedCue = dialogue.resolve({ name: 'Khmer Sculpture 3D', route: 'khmer-sculpture-3d' }, { mode: 'enter' });
    expect(syncedCue.message).toBe('Inspect Banteay Srei sandstone lintels in 3D.');
    expect(dialogue.isApprovedLine('khmer-sculpture-3d', syncedCue.message)).toBe(true);
    expect(dialogue.isApprovedLine('users-admin', 'Should be ignored.')).toBe(false);

    const khmerSection = dialogue.describeSection({ id: 'khmer', name: 'Khmer History', modules: new Array(8) });
    expect(khmerSection).toContain('8 interactive 3D explorers');
    expect(khmerSection.length).toBeLessThanOrEqual(180);

    const newsSection = dialogue.describeSection({ id: 'news', name: 'News & Updates', modules: [] });
    expect(newsSection).toContain('National Reading Week Starts Monday');

    expect(dialogue.describeFreshUpdate()).toBe('New since your last visit: Cambodia 3D Spatial Map.');
  });

  it('routes Khmer History Archive selections from CommandPalette directly via flyToPage on home', () => {
    const appSource = readFileSync(resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    const block = appSource.slice(
      appSource.indexOf('const chooseCoreDestination'),
      appSource.indexOf('const openGamesPage'),
    );
    expect(block).toContain('KHMER_SUBJECT_PAGES');
    expect(block.indexOf('KHMER_SUBJECT_PAGES')).toBeLessThan(block.indexOf('universeRoute(id)'));
  });
});
