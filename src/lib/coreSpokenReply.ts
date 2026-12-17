import { normalizeCoreQuery } from './coreAdaptiveVocabulary';
import {
  getAllHighlights,
  getKnowledgeCounts,
  getLiveAnnouncements,
  getLiveUniverseStats,
  matchFaq,
  searchKnowledgeItems,
} from './coreKnowledge';
import { corePathLabel, isWhatsNewQuery, searchCore } from './coreSearch';
import type { SitePage } from './sitePages';

export interface CoreSpokenContext {
  /** 0-based turn index inside the open conversation. Turn 0 matches deterministic 2-arg output. */
  readonly turnIndex?: number;
  /** Previous turn's matched pages (for follow-ups like "tell me more" or "what else?"). */
  readonly previousHits?: readonly SitePage[];
  /** Previous turn's normalized query. */
  readonly previousQuery?: string;
  /** Newly added site items detected since the browser's last visit. */
  readonly freshUpdates?: readonly string[];
}

function pick<T>(variants: readonly T[], turnIndex = 0): T {
  if (!turnIndex || turnIndex <= 0) return variants[0];
  return variants[turnIndex % variants.length];
}

function trimSentence(text: string, maxLen = 195): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen - 1).replace(/\s+\S*$/, '');
  return /[.!?]$/.test(cut) ? cut : `${cut}.`;
}

function joinNatural(items: readonly string[]): string {
  if (!items.length) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

function stripEndPunct(s: string): string {
  return s.replace(/[.!?]+$/, '').trim();
}

function lowerFirst(s: string): string {
  if (!s) return s;
  if (/^(TOEFL|ISEC|GEP|CMC|API|ESL|3D|Kid|World Class|Angkor|Phnom Penh|Cambodia|Khmer|Tonl)/.test(s)) return s;
  return s[0].toLowerCase() + s.slice(1);
}

function isGreeting(norm: string): boolean {
  return /^(hi|hello|hey|yo|hiya|greetings|good morning|good afternoon|good evening|hi core|hello core|hey core|hi sphere|hello sphere|hey sphere)$/.test(norm);
}

function isThanksOrBye(norm: string): 'thanks' | 'bye' | null {
  if (/^(thanks|thank you|thank you so much|thanks a lot|thx|cheers|appreciate it|awesome thanks|cool thanks|great thanks|nice thanks)$/.test(norm)) return 'thanks';
  if (/^(bye|goodbye|see you|see ya|later|good night|goodnight|done|all set|never mind|nevermind)$/.test(norm)) return 'bye';
  return null;
}

function isHelpOrIdentity(norm: string): boolean {
  return /^(help|help me|who are you|what are you|what can you do|how do you work|how does this work|what do you know|what can i ask)$/.test(norm)
    || /\b(what can you do|who are you|what can i ask|how do you help)\b/.test(norm);
}

function isFollowUpMore(norm: string): 'more' | 'other' | 'open' | null {
  if (/^(tell me more|more info|more details|details|explain that|what is that|whats inside|describe it)$/.test(norm)) return 'more';
  if (/^(what else|anything else|another|another one|show another|next one|other options|more options)$/.test(norm)) return 'other';
  if (/^(open it|open that|open the first one|take me there|go there|launch it|yes open it)$/.test(norm)) return 'open';
  return null;
}

function answerInventoryQuestion(norm: string): string | null {
  const counts = getKnowledgeCounts();
  if (/\bhow many\b/.test(norm) && /\b(book|books|reader|readers|story|stories)\b/.test(norm)) {
    return `The Reading room currently holds ${counts.books} books and classic reader workbooks across shelves from Kid 1 up to teacher guides.`;
  }
  if (/\bhow many\b/.test(norm) && /\b(game|games|arcade)\b/.test(norm)) {
    return `You have ${counts.learningGames} skill-building learning games plus ${counts.arcadeGames} live arcade games inside The Brain Lounge.`;
  }
  if (/\bhow many\b/.test(norm) && /\b(khmer|cambodia|history|3d|explorer|explorers)\b/.test(norm)) {
    return `The Khmer History Archive includes ${counts.khmerExplorers} interactive destinations. Its Time Archive has five historical chambers and nine focused learning threads, with connected maps and landmark exhibits.`;
  }
  if (/\bhow many\b/.test(norm) && /\b(page|pages|destination|destinations|section|sections|resource|resources)\b/.test(norm)) {
    return `I'm tracking ${counts.pages} main sections, ${counts.khmerExplorers} Khmer heritage explorers, ${counts.books} library books, and ${counts.learningGames + counts.arcadeGames} games right now.`;
  }
  if (/\b(how many|any)\b/.test(norm) && /\b(drill|drills|activity|active|submitted|today|week)\b/.test(norm)) {
    const stats = getLiveUniverseStats();
    if (!stats) {
      return 'Live drill totals have not synced yet. Open Live class results or Announcements to check the latest updates.';
    }
    const parts = [`${stats.drillsToday} drills logged today`];
    if (typeof stats.drillsThisWeek === 'number') parts.push(`${stats.drillsThisWeek} this week`);
    return `From the latest public snapshot, there are ${parts.join(' and ')}. No individual student names or scores are read aloud here.`;
  }
  return null;
}

function answerWhatsNew(freshUpdates: readonly string[], turnIndex: number): string {
  const highlights = getAllHighlights();
  const announcements = getLiveAnnouncements();
  const newestTitles = highlights.slice(0, 3).map((h) => h.title);

  if (freshUpdates.length > 0) {
    const listed = joinNatural(freshUpdates.slice(0, 2));
    return trimSentence(
      `Since your last visit, ${listed} ${freshUpdates.length === 1 ? 'was' : 'were'} added. I put the newest destinations right below for you.`,
    );
  }
  if (announcements.length > 0 && newestTitles.length > 0) {
    return trimSentence(
      pick([
        `Recently added: ${joinNatural(newestTitles.slice(0, 2))}. Latest notice on the board: ${announcements[0].title}. Pick any row below to explore.`,
        `Here's what's fresh — ${joinNatural(newestTitles.slice(0, 2))}, plus a notice titled ${announcements[0].title}. Choose one below when ready.`,
      ], turnIndex),
    );
  }
  if (newestTitles.length > 0) {
    return trimSentence(
      pick([
        `Here's what's new right now: ${joinNatural(newestTitles)}. Pick any one below to jump straight in.`,
        `Our newest additions are ${joinNatural(newestTitles)}. I listed them below so you can take a look.`,
      ], turnIndex),
    );
  }
  return 'Check Announcements or What is live below for the newest updates across Creative Minds.';
}

/**
 * Natural, public-catalog-grounded spoken reply for the CMC Sphere Core.
 * Deterministic for identical `(query, admin)` calls when `context` is omitted,
 * while supporting natural turn variation and follow-ups during live dialogue.
 * Never fabricates facts, exposes private scores, or triggers navigation.
 */
export function coreSpokenReply(query: string, admin: boolean, context?: CoreSpokenContext): string {
  const turn = context?.turnIndex ?? 0;
  const fresh = context?.freshUpdates ?? [];
  const norm = normalizeCoreQuery(query);

  if (!norm) {
    return 'What would you like to explore? Ask for a subject, a book, a game, or what is new.';
  }

  // 1. Conversational greetings (including Khmer-English warmth normalized from Sousdey / Choum Reap Suor)
  if (isGreeting(norm)) {
    const topNew = fresh[0] ?? getAllHighlights()[0]?.title;
    if (fresh.length > 0 && topNew) {
      return trimSentence(`Hello, welcome back! ${topNew} is new since your last visit. Where would you like to go?`);
    }
    return trimSentence(
      pick([
        'Hello! I can guide you to TOEFL practice, the Reading room, games, teacher tools, or the Khmer History 3D Archive. What are you looking for?',
        `Hey there! Ready to explore? Ask for any page, book, or game — or ask what's new to see ${topNew || 'recent updates'}.`,
        'Hi! Tell me a skill, subject, or destination, and I will pull up the best matches right below.',
      ], turn),
    );
  }

  // 2. Thanks & farewells
  const social = isThanksOrBye(norm);
  if (social === 'thanks') {
    return pick([
      'You are welcome! Just tap the microphone or type whenever you want to find something else.',
      'Happy to help! Let me know if you want to jump to another destination.',
      'Anytime! Good luck with your exploration.',
    ], turn);
  }
  if (social === 'bye') {
    return pick([
      'See you next time! The Core is right here whenever you come back.',
      'Take care! Press Command K or tap the Sphere anytime you need a guide.',
    ], turn);
  }

  // 3. Identity & live capabilities
  if (isHelpOrIdentity(norm)) {
    const counts = getKnowledgeCounts();
    return trimSentence(
      `I'm the CMC AI Core, your guide across ${counts.pages} pages, ${counts.khmerExplorers} Khmer 3D explorers, ${counts.books} books, and ${counts.learningGames + counts.arcadeGames} games. Try asking what's new, or name a topic.`,
    );
  }

  // 4. Multi-turn follow-ups referencing previous results (never auto-navigates)
  const followUp = isFollowUpMore(norm);
  const prevHits = context?.previousHits ?? [];
  if (followUp && prevHits.length > 0) {
    const top = prevHits[0];
    if (followUp === 'open') {
      return `I can't navigate automatically — click ${top.title} or press Enter below to open it right away.`;
    }
    if (followUp === 'more') {
      const sector = corePathLabel(top.id);
      return trimSentence(`${top.title}${sector ? ` is in ${sector}` : ''}: ${stripEndPunct(top.blurb)}. Click it below whenever you're ready.`);
    }
    if (followUp === 'other') {
      const rest = prevHits.slice(1, 4).map((p) => p.title);
      return rest.length
        ? trimSentence(`Other good matches are ${joinNatural(rest)}. Pick whichever fits what you need.`)
        : `${top.title} was the closest match for that search. Try another subject, skill, or ask what's new.`;
    }
  }

  // 5. "What's new?" — dynamically sourced from TICKER_HIGHLIGHTS & live Firestore announcements
  if (isWhatsNewQuery(query)) {
    return answerWhatsNew(fresh, turn);
  }

  // 6. Live catalog count / inventory questions
  const inventory = answerInventoryQuestion(norm);
  if (inventory) return trimSentence(inventory);

  // 7. Grounded FAQ question answers (reads directly from FAQS in landingData.ts)
  const faq = matchFaq(query);
  if (faq && faq.score >= 8) {
    return trimSentence(`${faq.summary} Open Questions & answers below if you'd like the full note.`);
  }

  // 8. Destination & deep catalog search (books, games, arcade cartridges, highlights, assessments, Kid 5–12)
  const hits = searchCore(query).filter((hit) => admin || hit.page.id !== 'users-admin');
  const knowledgeHits = searchKnowledgeItems(query, 3);
  const topItem = knowledgeHits[0]?.item;

  if (!hits.length) {
    const sampleNew = getAllHighlights()[0]?.title;
    const hints = sampleNew
      ? `TOEFL speaking, the Reading room, ${sampleNew}, or Learning games`
      : 'TOEFL speaking, the Reading room, Angkor Wat 3D, or Learning games';
    return trimSentence(
      pick([
        `I could not find that in the CMC catalog. Try asking for ${hints}.`,
        `I could not find that in the CMC catalog. You could ask what's new, or name a subject like ${hints}.`,
      ], turn),
    );
  }

  const top = hits[0].page;
  const second = hits[1]?.page;
  const sector = corePathLabel(top.id);

  // When the user asked for a specific book, game, arcade cartridge, or assessment inside a destination
  // (never hijack generic single-word destination queries like "library", "games", or "resources").
  const genericRouteWords = new Set([
    'library', 'reading', 'book', 'books', 'game', 'games', 'arcade', 'resource', 'resources',
    'worksheet', 'worksheets', 'toefl', 'news', 'announcements', 'pricing', 'faq', 'demo', 'demos',
    'teacher', 'classroom', 'results', 'features', 'toolkit', 'khmer', 'cambodia', 'history',
  ]);
  const queryWords = norm.split(' ').filter(Boolean);
  const isGenericDestinationQuery = queryWords.length === 1 && genericRouteWords.has(queryWords[0]);
  const isSpecificItemQuery = Boolean(
    topItem &&
    !isGenericDestinationQuery &&
    knowledgeHits[0].score >= 820 &&
    topItem.routeId === top.id &&
    topItem.title.toLowerCase() !== top.title.toLowerCase() &&
    ['book', 'game', 'arcade', 'assessment', 'kid-material', 'resource'].includes(topItem.kind),
  );
  if (isSpecificItemQuery && topItem) {
    if (topItem.kind === 'book') {
      return trimSentence(
        pick([
          `${topItem.title} is in the ${top.title}${topItem.meta ? ` (${topItem.meta})` : ''}. Open it below to browse the reader and workbook.`,
          `You'll find ${topItem.title} inside the ${top.title}. Click it below to open the shelf.`,
        ], turn),
      );
    }
    if (topItem.kind === 'game' || topItem.kind === 'arcade') {
      return trimSentence(
        pick([
          `${topItem.title} is ready inside ${top.title}${topItem.meta ? ` for ${topItem.meta.toLowerCase()}` : ''}. Select it below to launch.`,
          `Jump into ${topItem.title} via ${top.title} right below.`,
        ], turn),
      );
    }
    if (topItem.kind === 'assessment') {
      return trimSentence(
        pick([
          `I found ${topItem.title} under ${top.title}. Open the section below to preview the pack and answer key.`,
          `${topItem.title} sits inside ${top.title} — pick it below whenever you're ready.`,
        ], turn),
      );
    }
    return trimSentence(
      pick([
        `I found ${topItem.title} inside ${top.title}. Select the result below whenever you're ready.`,
        `${topItem.title} is available under ${top.title} right below.`,
      ], turn),
    );
  }

  // Khmer History Archive 3D exhibits get natural, vivid catalog phrasing
  if (sector === 'Khmer History Archive') {
    const desc = lowerFirst(stripEndPunct(top.blurb));
    return trimSentence(
      pick([
        `${top.title} is ready — ${desc}. Choose it below to enter.`,
        `I pulled up ${top.title} from the Khmer History Archive. ${stripEndPunct(top.blurb)}.`,
        `Sure thing — ${top.title} is at the top of the list below${second ? `, along with ${second.title}` : ''}.`,
      ], turn),
    );
  }

  // General destination hits — crisp, natural, informative, varied by turn
  const blurbLine = stripEndPunct(top.blurb);
  const shortBlurb = blurbLine.length <= 72 ? blurbLine : '';
  if (second && hits.length >= 2) {
    return trimSentence(
      pick([
        shortBlurb
          ? `Here's ${top.title} — ${lowerFirst(shortBlurb)}. I also pulled up ${second.title} below.`
          : `I pulled up ${top.title} in ${sector ?? 'the catalog'}, along with ${second.title} below. Pick where you'd like to go.`,
        `${top.title} looks like your best match, and ${second.title} is right beneath it. Choose whichever one fits.`,
        `Got it — ${top.title} is ready below${sector ? ` in ${sector}` : ''}, alongside ${second.title}.`,
      ], turn),
    );
  }

  return trimSentence(
    pick([
      shortBlurb
        ? `Here's ${top.title} — ${lowerFirst(shortBlurb)}. Select it below whenever you're ready.`
        : `I found ${top.title}${sector ? ` in ${sector}` : ''}. Select it below whenever you're ready to open it.`,
      `${top.title} is ready right below${sector ? ` inside ${sector}` : ''}. Click it when you want to head over.`,
      `Sure — I pulled up ${top.title} below so you can open it whenever you'd like.`,
    ], turn),
  );
}
