import { useCoreVoiceConversation } from '../hooks/useCoreVoiceConversation';
import { coreAdaptiveVocabulary } from '../lib/coreAdaptiveVocabulary';
import {
  getAdaptiveCorePrompts,
  getKnowledgeVersion,
  searchKnowledgeItems,
  subscribeCoreKnowledge,
} from '../lib/coreKnowledge';
import { coreSpokenReply } from '../lib/coreSpokenReply';
import { CORE_VOICE_PROSODY, selectNaturalEnglishVoice } from '../lib/coreVoiceSelector';
import { coreVoicePreferences } from '../lib/coreVoicePreferences';
import { createVoicePipeline } from '../lib/voiceCore/pipeline';
import { createNexusVoicePages, VOICE_PAGES } from '../lib/voiceCore/registries';
import { resolveVoiceIntent } from '../lib/voiceCore/intentResolver';
import type { NexusActionHandler, NexusContextState, NexusDestination } from '../lib/voiceCore/nexusBridge';
import { fromCoreVoiceMode } from '../lib/voiceCore/modeAdapter';
import { adaptVoiceResponseLength } from '../lib/voiceCore/responseComposer';
import { createVoiceApplicationActionHandler } from '../lib/voiceCore/applicationActionHandler';
import { VoiceDiagnostics } from './VoiceDiagnostics';
import { resolveRoute } from '../lib/sitePages';
import type { VoiceState } from '../lib/voiceCore/types';
import { getVoiceResources, resolveVoiceLanguage } from '../lib/voiceCore/languageResources';
import { buildContentIndex, searchContent } from '../lib/coreContent';
import { explainCoreDecision, explainCoreEvidence } from '../lib/coreDecisionVoice';
import { coreDecisionLabel, decideCore, type DecisionContext, type SurveyBearing } from '../lib/coreDecision';
import { selectUniverseRoute } from '../lib/universeInteractions';
import { coreMemory } from '../lib/coreMemory';
// The command palette — ⌘K / Ctrl-K from anywhere.
//
// Why a palette rather than a bigger search box: the site now has 27 pages in
// five groups, and the fastest way to reach any of them is to type three
// letters without leaving the keyboard. It doubles as the "live suggestions"
// surface — results narrow on every keystroke, arrow keys move, Enter opens.
//
// Accessibility is the hard part, so:
//   · role="dialog" + aria-modal, labelled by the input;
//   · focus is trapped in the panel and restored to whatever opened it;
//   · the list is a listbox with aria-activedescendant, so a screen reader
//     announces the highlighted row without moving focus off the input;
//   · Escape closes, and clicking the backdrop closes.
//
// The palette is lazy-mounted by the navbar: it costs nothing until first use.
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowRight, Clock3, CornerDownLeft, Mic, MicOff, Search, Sparkles, X } from 'lucide-react';
import type { SearchHit } from '../lib/searchPages';
import { ATLAS_SECTORS, atlasDestinations, CORE_RECOMMENDATION_SCORE, corePathLabel, searchCore } from '../lib/coreSearch';
import { PAGE_GROUPS, type SitePage } from '../lib/sitePages';
import { useProgress } from '../hooks/useProgress';

const EMPTY_NEXUS_DESTINATIONS: readonly NexusDestination[] = Object.freeze([]);
const EMPTY_NEXUS_CONTEXT: NexusContextState = Object.freeze({ destinationId: null, cardOpen: false });

interface CommandPaletteProps {
  open: boolean;
  atlas?: boolean;
  admin?: boolean;
  onAtlas?: () => void;
  onClose: () => void;
  onOpenPage: (id: string) => void;
  onNavigateVoice?: (routeId: string, signal: AbortSignal) => Promise<boolean>;
  onOpenVoicePanel?: () => void;
  nexusDestinations?: readonly NexusDestination[];
  nexusContext?: NexusContextState;
  onNexusAction?: NexusActionHandler;
  decisionContext?: () => DecisionContext | Promise<DecisionContext>;
  onShowSurvey?: (bearing: SurveyBearing) => void;
}

/** Which group a page belongs to, for the little label on each row. */
function groupLabel(page: SitePage): string {
  return PAGE_GROUPS.find((g) => g.id === page.group)?.title ?? '';
}

export function CommandPalette({ open, atlas = false, admin = false, onAtlas, onClose, onOpenPage, onNavigateVoice, onOpenVoicePanel, nexusDestinations = EMPTY_NEXUS_DESTINATIONS, nexusContext = EMPTY_NEXUS_CONTEXT, onNexusAction, decisionContext, onShowSurvey }: CommandPaletteProps) {
  const progress = useProgress();
  const memory = useSyncExternalStore(coreMemory.subscribe, coreMemory.getSnapshot, coreMemory.getSnapshot);
  const knowledgeVersion = useSyncExternalStore(subscribeCoreKnowledge, getKnowledgeVersion, getKnowledgeVersion);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [sector, setSector] = useState('');
  const [rated, setRated] = useState('');
  const ratedRef = useRef('');
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusTo = useRef<HTMLElement | null>(null);
  const listId = useId();
  const preference = useSyncExternalStore(coreVoicePreferences.subscribe, coreVoicePreferences.getSnapshot, coreVoicePreferences.getSnapshot);
  const nexusVoicePages = useMemo(() => createNexusVoicePages(nexusDestinations), [nexusDestinations]);
  const registeredVoicePages = useMemo(() => [...nexusVoicePages, ...VOICE_PAGES], [nexusVoicePages]);
  const voiceResources = getVoiceResources(resolveVoiceLanguage(typeof document === 'undefined' ? undefined : document.documentElement.lang));
  const [decisionSnapshot, setDecisionSnapshot] = useState<{ factory: NonNullable<CommandPaletteProps['decisionContext']>; context: DecisionContext } | null>(null);
  const [voiceReply, setVoiceReply] = useState('');
  const [voiceError, setVoiceError] = useState('');
  const [voiceState, setVoiceState] = useState<VoiceState>('IDLE');
  const [voiceOutcome, setVoiceOutcome] = useState<'success' | 'error' | null>(null);
  const [voiceIntentLabel, setVoiceIntentLabel] = useState('');
  const [lastFinalTranscript, setLastFinalTranscript] = useState('—');
  const [diagnosticIntent, setDiagnosticIntent] = useState('—');
  const [diagnosticDestination, setDiagnosticDestination] = useState('—');
  const [lastActionId, setLastActionId] = useState('—');
  const [lastActionAcknowledgement, setLastActionAcknowledgement] = useState('—');
  const finalSequence = useRef(0);
  const replyRef = useRef<HTMLParagraphElement>(null);
  const spokenRef = useRef<SpeechSynthesisUtterance | null>(null);
  const [replySequence, setReplySequence] = useState(0);
  const [replyShouldSpeak, setReplyShouldSpeak] = useState(false);
  const [voiceResponseId, setVoiceResponseId] = useState('');
  const replyTimer = useRef<number | null>(null);
  const turnRef = useRef<{ count: number; lastQuery: string; lastHits: SitePage[] }>({ count: 0, lastQuery: '', lastHits: [] });
  const stopReply = useCallback(() => {
    if (replyTimer.current !== null) { window.clearTimeout(replyTimer.current); replyTimer.current = null; }
    if (spokenRef.current) {
      spokenRef.current.onstart = spokenRef.current.onend = spokenRef.current.onerror = null;
      spokenRef.current = null;
      try { window.speechSynthesis.cancel(); } catch { /* unavailable */ }
      window.dispatchEvent(new CustomEvent('cmc-core-reply-presence', { detail: false }));
    }
  }, []);
  const requestStopReply = useCallback(() => {
    window.dispatchEvent(new CustomEvent('cmc-core-stop-reply'));
  }, []);
  const voiceApplicationHandler = useMemo(() => createVoiceApplicationActionHandler({
    getCurrentRoute: () => resolveRoute(window.location.hash),
    getVoicePage: (id) => registeredVoicePages.find((page) => page.id === id),
    getNexusDestinations: () => nexusDestinations.map((destination) => destination.name),
    performNexusAction: (action, signal) => onNexusAction?.(action, signal) ?? Promise.resolve(false),
    navigateTo: async (routeId, signal) => {
      const parentDestination = nexusDestinations.find((destination) => destination.route === routeId || destination.modules.some((module) => module.route === routeId));
      if (parentDestination) {
        if (!onNexusAction || signal.aborted) return false;
        // Let the live globe validate and enter its existing route/dialogue flow; a card preview is not navigation.
        return onNexusAction({ action: 'navigate', destinationId: parentDestination.id, route: routeId }, signal);
      }
      return signal.aborted ? false : onNavigateVoice?.(routeId, signal) ?? false;
    },
    isVoicePanelOpen: () => open && !atlas,
    openVoicePanel: () => { if (onOpenVoicePanel) { onOpenVoicePanel(); return true; } return false; },
    closeVoicePanel: () => { if (open && !atlas) { onClose(); return true; } return false; },
    getVoiceMode: () => fromCoreVoiceMode(coreVoicePreferences.getSnapshot().mode),
    setVoiceMode: mode => {
      if (!preference.ready) return false;
      coreVoicePreferences.setMode(mode === 'GUIDED' ? 'GUIDE' : mode);
      return coreVoicePreferences.getSnapshot().mode === (mode === 'GUIDED' ? 'GUIDE' : mode);
    },
    stopSpeaking: () => {
      const active = typeof window !== 'undefined' && Boolean(window.speechSynthesis?.speaking);
      if (active) requestStopReply();
      return active;
    },
  }), [open, atlas, onNavigateVoice, onOpenVoicePanel, onClose, preference.ready, requestStopReply, registeredVoicePages, nexusDestinations, onNexusAction]);
  const voicePipeline = useMemo(() => createVoicePipeline({
    getContext: () => {
      const currentRoute = typeof window === 'undefined' ? 'home' : resolveRoute(window.location.hash);
      const currentPage = registeredVoicePages.find((page) => page.route === currentRoute);
      return {
      currentRoute,
      currentSection: currentPage?.category ?? null, currentSphereNode: nexusContext.destinationId,
      activePanel: nexusContext.cardOpen ? 'destination-card' : 'command-palette',
      selectedStructure: null, selectedActivity: null, previousRoute: null,
      availableActions: nexusDestinations.length ? ['preview', 'highlight', 'navigate', 'reset'] : [],
      speechMuted: coreVoicePreferences.getSnapshot().mode === 'SILENT', recentIntent: null,
      recentDestination: nexusContext.destinationId, lastClarification: null,
      };
    },
    getPages: () => registeredVoicePages,
    getMode: () => fromCoreVoiceMode(coreVoicePreferences.getSnapshot().mode),
    onStateChange: setVoiceState,
    onAction: (request, signal) => voiceApplicationHandler(request, signal),
    onActionPending: (_request, _resolution, text) => {
      requestStopReply();
      setVoiceReply(text);
      setReplyShouldSpeak(false);
      setVoiceResponseId('');
      setReplySequence(sequence => sequence + 1);
    },
  }), [requestStopReply, voiceApplicationHandler, registeredVoicePages, nexusContext, nexusDestinations]);
  const voiceContext = useCallback(() => {
    const currentRoute = typeof window === 'undefined' ? 'home' : resolveRoute(window.location.hash);
    const currentPage = registeredVoicePages.find((page) => page.route === currentRoute);
    return {
      currentRoute,
      currentSection: currentPage?.category ?? null, currentSphereNode: nexusContext.destinationId,
      activePanel: nexusContext.cardOpen ? 'destination-card' : open && !atlas ? 'command-palette' : null,
      selectedStructure: null, selectedActivity: null, previousRoute: null,
      availableActions: nexusDestinations.length ? ['preview', 'highlight', 'navigate', 'reset'] : [],
      speechMuted: coreVoicePreferences.getSnapshot().mode === 'SILENT', recentIntent: null,
      recentDestination: turnRef.current.lastHits[0]?.id ?? nexusContext.destinationId, lastClarification: null,
    };
  }, [open, atlas, nexusContext, nexusDestinations, registeredVoicePages]);
  const processVoiceRequest = useCallback((text: string, recognitionId: string) => {
    setLastFinalTranscript(text);
    stopReply();
    setVoiceError('');
    setVoiceOutcome(null);
    setVoiceResponseId('');
    voicePipeline.setContext(voiceContext());
    const matchedPages = searchCore(text).map((h) => h.page).filter((page) => admin || page.id !== 'users-admin');
    const previous = turnRef.current;
    turnRef.current = {
      count: previous.count + 1,
      lastQuery: text,
      lastHits: matchedPages.length ? matchedPages : previous.lastHits,
    };
    setQuery(text); setActive(0);
    void voicePipeline.processFinal({ transcript: text, recognitionId }).then(turn => {
      if (!turn) return;
      setVoiceIntentLabel(turn.resolution.intent.category.replace(/_/g, ' ').toLowerCase());
      setDiagnosticIntent(`${turn.resolution.intent.category} (${turn.resolution.intent.id})`);
      setDiagnosticDestination(turn.acknowledgement?.targetId ?? turn.resolution.entities.pageId ?? '—');
      if (turn.acknowledgement) {
        setVoiceOutcome(turn.acknowledgement.ok ? 'success' : 'error');
        setLastActionId(turn.acknowledgement.actionId ?? '—');
        setLastActionAcknowledgement(`${turn.acknowledgement.status} — ${turn.acknowledgement.safeUserMessage}`);
      }
      const legacyReply = adaptVoiceResponseLength(coreSpokenReply(text, admin, {
        turnIndex: previous.count, previousQuery: previous.lastQuery, previousHits: previous.lastHits,
      }), fromCoreVoiceMode(coreVoicePreferences.getSnapshot().mode));
      const groundedVoiceTurn = Boolean(turn.resolution.intent.actionId || turn.resolution.approvedAnswer);
      setVoiceReply(groundedVoiceTurn ? turn.response : legacyReply);
      setReplyShouldSpeak(turn.shouldSpeak);
      setVoiceResponseId(turn.responseId);
      setReplySequence(sequence => sequence + 1);
    });
  }, [admin, stopReply, voicePipeline, open, atlas, nexusContext, nexusDestinations, voiceContext]);
  const microphone = useCoreVoiceConversation(open && !atlas, text => {
    processVoiceRequest(text, `palette-final-${++finalSequence.current}`);
  }, text => { setQuery(text); setActive(0); setVoiceReply(''); setVoiceResponseId(''); });

  useEffect(() => {
    const microphoneState = (event: Event) => {
      if ((event as CustomEvent).detail === true) voicePipeline.startListening();
      else voicePipeline.endListening();
    };
    const stopReplyRequestHandler = () => { stopReply(); };
    window.addEventListener('cmc-core-microphone', microphoneState);
    window.addEventListener('cmc-core-stop-reply', stopReplyRequestHandler);
    return () => {
      window.removeEventListener('cmc-core-microphone', microphoneState);
      window.removeEventListener('cmc-core-stop-reply', stopReplyRequestHandler);
    };
  }, [voicePipeline, stopReply]);

  useEffect(() => {
    if (!voiceResponseId || !voiceReply || !replySequence) return;
    if (!open || atlas || !replyShouldSpeak || preference.mode === 'SILENT') {
      voicePipeline.completeResponse(voiceResponseId);
      return;
    }
    const caption = replyRef.current;
    if (!caption || caption.textContent !== voiceReply) return;
    const playbackFailed = () => {
      setVoiceError('Voice playback unavailable; the response is shown below.');
      voicePipeline.completeResponse(voiceResponseId, true);
    };
    try {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { playbackFailed(); return; }
      const utterance = new SpeechSynthesisUtterance(caption.textContent);
      utterance.lang = CORE_VOICE_PROSODY.lang;
      utterance.rate = CORE_VOICE_PROSODY.rate * (preference.mode === 'GUIDE' ? 0.92 : 1);
      utterance.pitch = CORE_VOICE_PROSODY.pitch;
      utterance.volume = CORE_VOICE_PROSODY.volume;
      const chosen = selectNaturalEnglishVoice(window.speechSynthesis.getVoices?.() ?? []);
      if (chosen) utterance.voice = chosen;
      spokenRef.current = utterance;
      utterance.onstart = () => { if (spokenRef.current === utterance) { voicePipeline.markSpeaking(voiceResponseId); window.dispatchEvent(new CustomEvent('cmc-core-reply-presence', { detail: true })); } };
      utterance.onend = () => { if (spokenRef.current === utterance) { if (replyTimer.current !== null) window.clearTimeout(replyTimer.current); replyTimer.current = null; spokenRef.current = null; voicePipeline.completeResponse(voiceResponseId); window.dispatchEvent(new CustomEvent('cmc-core-reply-presence', { detail: false })); } };
      utterance.onerror = () => { if (spokenRef.current === utterance) { if (replyTimer.current !== null) window.clearTimeout(replyTimer.current); replyTimer.current = null; spokenRef.current = null; playbackFailed(); window.dispatchEvent(new CustomEvent('cmc-core-reply-presence', { detail: false })); } };
      replyTimer.current = window.setTimeout(() => { stopReply(); playbackFailed(); }, 20000);
      window.speechSynthesis.speak(utterance);
    } catch { stopReply(); playbackFailed(); }
    return () => { stopReply(); };
  }, [open, atlas, voiceReply, replySequence, replyShouldSpeak, voiceResponseId, preference.mode, stopReply, voicePipeline]);
  useEffect(() => {
    const hide = () => {
      if (!document.hidden) return;
      stopReply();
      if (voiceResponseId) voicePipeline.completeResponse(voiceResponseId);
    };
    document.addEventListener('visibilitychange', hide);
    return () => document.removeEventListener('visibilitychange', hide);
  }, [stopReply, voiceResponseId, voicePipeline]);
  useEffect(() => {
    let scope = coreMemory.getScope();
    coreAdaptiveVocabulary.setScope(scope);
    return coreMemory.subscribe(() => {
      const next = coreMemory.getScope();
      if (scope !== next) {
        scope = next;
        coreAdaptiveVocabulary.setScope(next);
        turnRef.current = { count: 0, lastQuery: '', lastHits: [] };
        stopReply(); setVoiceReply(''); setQuery('');
      }
    });
  }, [stopReply]);

  const hits = useMemo(() => { void knowledgeVersion; return searchCore(query); }, [query, knowledgeVersion]);
  const itemHintsByRoute = useMemo(() => {
    void knowledgeVersion;
    const map = new Map<string, string>();
    const trimmed = query.trim();
    if (!trimmed || trimmed.split(/\s+/).length < 2 && trimmed.length < 10) return map;
    for (const match of searchKnowledgeItems(trimmed, 6)) {
      const item = match.item;
      if (match.score < 760 || map.has(item.routeId)) continue;
      if (item.kind === 'book' || item.kind === 'game' || item.kind === 'arcade' || item.kind === 'assessment' || item.kind === 'kid-material' || item.kind === 'announcement') {
        map.set(item.routeId, item.meta ? `${item.title} · ${item.meta}` : item.title);
      }
    }
    return map;
  }, [query, knowledgeVersion]);
  const adaptivePrompts = useMemo(() => {
    void knowledgeVersion;
    return getAdaptiveCorePrompts(memory.session.recentDestinations);
  }, [knowledgeVersion, memory.session.recentDestinations]);
  useEffect(() => {
    if (!open || atlas || !decisionContext) return;
    let active = true;
    void Promise.resolve().then(() => decisionContext()).then((context) => {
      if (active) setDecisionSnapshot({ factory: decisionContext, context });
    }).catch(() => {
      // Search and direct navigation still work if the recommendation data chunk is unavailable.
    });
    return () => { active = false; };
  }, [open, atlas, decisionContext]);

  const destinations = useMemo(() => atlasDestinations(admin), [admin]);
  // This list belongs to the current tab and account, not the browser-wide Flight Log.
  const recents = memory.session.recentDestinations
    .filter((id) => id !== memory.session.currentDestination)
    .map((id) => destinations.find((destination) => destination.id === id))
    .filter((page): page is SitePage => Boolean(page)).slice(0, 4);
  const charted = useMemo(() => new Set(progress?.state.seen ?? []), [progress?.state.seen]);
  const searchCandidates = hits.filter(({ score, page }) => score === CORE_RECOMMENDATION_SCORE && (admin || page.id !== 'users-admin')).map(({ page }) => page.id);
  const context = open && !atlas && decisionSnapshot?.factory === decisionContext ? decisionSnapshot?.context : undefined;
  const request = query.trim() ? { type: 'search' as const, candidates: searchCandidates, contentIds: context ? searchContent(buildContentIndex(context.catalog), query) : [] } : { type: 'next' as const };
  const decision = context ? decideCore(context, request) : undefined;
  const action = decision?.action;
  const suggestedRoute = action && (action.type === 'open-route' || action.type === 'view-access') ? action.route
    : action?.type === 'stay' ? context?.location : null;
  const suggestedPage = destinations.find(({ id }) => id === suggestedRoute);
  const nextAction = !query.trim() && action && (action.type !== 'show-survey' || onShowSurvey) ? action : null;
  const explanation = decision && explainCoreDecision(decision);
  const ratingKey = open && !atlas && !query.trim() && decision && nextAction?.type === 'open-route' &&
    (decision.kind === 'PRACTICE' || decision.kind === 'EXPLORE' || decision.kind === 'REVIEW' || decision.kind === 'CREATE')
    ? JSON.stringify([decision.kind, nextAction.route, decision.content ?? null, context?.location ?? null, coreMemory.getScope()]) : '';
  const ratingIdentity = coreMemory.captureIdentity();
  const rate = async (response: 'helpful' | 'not-for-me') => {
    if (!ratingKey || ratedRef.current === ratingKey || !decision || !nextAction || nextAction.type !== 'open-route' || !decisionContext) return;
    let latestContext: DecisionContext;
    try { latestContext = await decisionContext(); } catch { return; }
    const current = decideCore(latestContext);
    if (latestContext.location !== context?.location || current.kind !== decision.kind || current.action?.type !== 'open-route' || current.action.route !== nextAction.route || JSON.stringify(current.content ?? null) !== JSON.stringify(decision.content ?? null) || !ratingIdentity()) return;
    if (decision.kind !== 'PRACTICE' && decision.kind !== 'EXPLORE' && decision.kind !== 'REVIEW' && decision.kind !== 'CREATE') return;
    ratedRef.current = ratingKey;
    setRated(ratingKey);
    if (!coreMemory.recordRecommendationFeedback({ type: decision.kind, destination: nextAction.route, context: context?.location ?? null, response }, ratingIdentity)) {
      ratedRef.current = ''; setRated('');
    }
  };
  const rows: SitePage[] = query ? hits.map((h) => h.page).filter((page) => admin || page.id !== 'users-admin')
    : atlas ? destinations.filter((page) => !sector || corePathLabel(page.id) === sector) : recents.filter(({ id }) => !nextAction || id !== suggestedPage?.id);
  if (query && suggestedPage && (decision?.content || rows.some(({ id }) => id === suggestedPage.id))) {
    const previous = rows.findIndex(({ id }) => id === suggestedPage.id);
    if (previous >= 0) rows.splice(previous, 1);
    rows.unshift(suggestedPage);
  }
  const showWhy = Boolean(decision && (nextAction || (query.trim() && suggestedPage) || (!action && (!query.trim() || !rows.length))));
  const highlightFor = (page: SitePage): [number, number] | undefined =>
    hits.find((h: SearchHit) => h.page.id === page.id)?.titleRange;

  useEffect(() => {
    if (!open) return;
    restoreFocusTo.current = document.activeElement as HTMLElement | null;
    voicePipeline.reset();
    setQuery(''); setVoiceReply(''); setVoiceError(''); setVoiceIntentLabel(''); setVoiceState('IDLE'); setVoiceResponseId(''); setReplyShouldSpeak(false);
    turnRef.current = { count: 0, lastQuery: '', lastHits: [] };
    setActive(0);
    setSector('');
    ratedRef.current = ''; setRated('');
    // Wait a frame so the panel is mounted and the input can take focus.
    const t = window.setTimeout(() => inputRef.current?.focus(), 30);
    return () => {
      window.clearTimeout(t);
      restoreFocusTo.current?.focus?.();
    };
  }, [open, voicePipeline]);


  // Keep the highlighted row in view when arrow-keying past the fold.
  useEffect(() => {
    if (!open) return;
    const el = panelRef.current?.querySelector(`[data-row="${active}"]`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [active, open]);

  const searchTopic = rows[0]?.id ?? null;
  const rememberSearch = useCallback((selected?: string) => {
    if (query.trim()) coreMemory.recordSearch(selected ?? searchTopic);
  }, [query, searchTopic]);
  const dismiss = () => {
    microphone.cancel(); stopReply(); voicePipeline.interrupt();
    rememberSearch();
    onClose();
  };

  const choose = async (page: SitePage | undefined) => {
    microphone.cancel(); stopReply();
    rememberSearch(page?.id);
    if (!page) return;
    if (query.trim()) coreAdaptiveVocabulary.learn(query, page.id);
    if (query.trim() && decision?.content && page.id === suggestedPage?.id && decisionContext) {
      try {
        const latest = decideCore(await decisionContext(), request);
        if (JSON.stringify(latest.content ?? null) !== JSON.stringify(decision.content) || latest.action?.type !== 'open-route' || latest.action.route !== page.id) return;
      } catch {
        return;
      }
    }
    if (!(suggestedPage?.id === page.id && context?.location === page.id && action?.type !== 'view-access')) {
      selectUniverseRoute(page.id, atlas ? 'atlas' : 'core');
      onOpenPage(page.id);
    }
    onClose();
  };
  const acceptNext = async () => {
    if (!nextAction || !decisionContext) return;
    // Re-run the application rule against current access/memory before using a CTA.
    let latestDecision;
    try { latestDecision = decideCore(await decisionContext()); } catch { return; }
    const latest = latestDecision.action;
    if (!latest || latest.type !== nextAction.type || JSON.stringify(latestDecision.content ?? null) !== JSON.stringify(decision?.content ?? null)) return;
    if (latest.type === 'show-survey' && nextAction.type === 'show-survey' && latest.ring === nextAction.ring && latest.signal === nextAction.signal && onShowSurvey) {
      onShowSurvey(latest);
      onClose();
    } else if (latest.type === 'stay') {
      onClose();
    } else if ('route' in latest && 'route' in nextAction && latest.route === nextAction.route) choose(suggestedPage);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      dismiss();
      return;
    }
    if (event.target !== inputRef.current) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((i) => (rows.length ? (i + 1) % rows.length : 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((i) => (rows.length ? (i - 1 + rows.length) % rows.length : 0));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      const text = query.trim();
      if (!atlas && text) {
        const resolution = resolveVoiceIntent(text, voiceContext(), registeredVoicePages);
        const commandLike = Boolean(resolution.intent.actionId || resolution.approvedAnswer)
          || /^(show|highlight|open|go to|take me|visit|navigate|where|what can|what is available|tell me about|reset|list|go back to nexus)\b/i.test(text);
        if (commandLike) {
          processVoiceRequest(text, `palette-text-${++finalSequence.current}`);
          return;
        }
      }
      if (!rows[active] && nextAction) acceptNext();
      else choose(rows[active]);
    }
  };

  // Simple focus trap: Tab cycles inside the panel.
  const onPanelKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== 'Tab') {
      onKeyDown(event);
      return;
    }
    const focusables = panelRef.current?.querySelectorAll<HTMLElement>(
      'input, select, button, [href], [tabindex]:not([tabindex="-1"])',
    );
    if (!focusables || focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
  };

  if (!open) return null;

  return (
    <div
      className="cmc-palette-backdrop"
      onPointerDown={(e) => { if (e.target === e.currentTarget) dismiss(); }}
    >
      <div
        ref={panelRef}
        className="cmc-palette"
        role="dialog"
        aria-modal="true"
        aria-label={atlas ? "Star Atlas" : "CMC AI Core"}
        onKeyDown={onPanelKeyDown}
      >
        <div className="cmc-core-guide">
          <span className="cmc-core-guide__orb" aria-hidden="true"><Sparkles size={20} /></span>
          <div><strong>{atlas ? 'STAR ATLAS' : 'CMC AI CORE'}</strong><p>{atlas ? `${destinations.filter((page) => charted.has(page.id)).length} of ${destinations.length} destinations charted in this browser.` : 'Ask a question or search for a destination. This guide searches the CMC catalog.'}</p></div>
          <button type="button" onClick={dismiss} aria-label={atlas ? "Close Star Atlas" : "Close CMC AI Core"}><X size={18} aria-hidden="true" /></button>
        </div>
        <div className="cmc-palette-input">
          <Search className="h-4 w-4 shrink-0 opacity-60" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { microphone.cancel(); stopReply(); voicePipeline.interrupt(); setVoiceReply(''); setVoiceResponseId(''); setReplyShouldSpeak(false); setQuery(e.target.value); setActive(0); }}
            placeholder={atlas ? "Find a destination…" : "Show me TOEFL speaking resources…"}
            aria-label={atlas ? "Search the Star Atlas" : "Ask the CMC AI Core"}
            role="combobox"
            aria-autocomplete="list"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={rows[active] ? `${listId}-${active}` : undefined}
            autoComplete="off"
            spellCheck={false}
            maxLength={180}
          />
          {!atlas && <button type="button" className="cmc-core-mic" data-voice-state={microphone.listening ? 'listening' : voiceState.toLowerCase()} aria-label={microphone.listening ? 'Stop listening' : 'Talk to Core'} aria-pressed={microphone.listening} disabled={!microphone.supported} onClick={() => { stopReply(); voicePipeline.interrupt(); setVoiceReply(''); setVoiceResponseId(''); setReplyShouldSpeak(false); if (microphone.listening) microphone.cancel(); else microphone.start(); }}>
            {microphone.listening ? <MicOff size={19} aria-hidden="true" /> : <Mic size={19} aria-hidden="true" />}
          </button>}
          {query ? (
            <button type="button" className="cmc-palette-clear" onClick={() => { microphone.cancel(); stopReply(); voicePipeline.interrupt(); setVoiceReply(''); setVoiceResponseId(''); setReplyShouldSpeak(false); setQuery(''); setActive(0); inputRef.current?.focus(); }} aria-label="Clear search">
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : (
            <kbd className="cmc-palette-kbd">Esc</kbd>
          )}
        </div>

        {!atlas && <div className="cmc-core-voice-info" data-voice-state={voiceState.toLowerCase()} data-response-mode={preference.mode.toLowerCase()} data-action-outcome={voiceOutcome ?? undefined}>
          <p lang={resolveVoiceLanguage(typeof document === 'undefined' ? undefined : document.documentElement.lang)}>{voiceResources.listen}</p>
          <p role="status">{microphone.supported ? microphone.status : voiceResources.typeFallback}{voiceIntentLabel ? ` Request type: ${voiceIntentLabel} (${voiceState.toLowerCase()}).` : ''}</p>
          <div className="cmc-core-voice-settings">
            <span>Response mode</span>
            <div role="group" aria-label="Voice response mode" className="cmc-core-voice-mode-options">
              <button type="button" disabled={!preference.ready} aria-pressed={preference.mode === 'ESSENTIAL'} onClick={() => coreVoicePreferences.setMode('ESSENTIAL')}>Essential</button>
              <button type="button" disabled={!preference.ready} aria-pressed={preference.mode === 'GUIDE'} onClick={() => coreVoicePreferences.setMode('GUIDE')}>Guided</button>
              <button type="button" disabled={!preference.ready} aria-pressed={preference.mode === 'SILENT'} onClick={() => coreVoicePreferences.setMode('SILENT')}>Silent</button>
            </div>
            <button type="button" disabled={!preference.ready} onClick={() => coreVoicePreferences.toggle()} aria-pressed={preference.mode !== 'SILENT'}>{preference.mode === 'SILENT' ? 'Unmute voice response' : 'Mute voice response'}</button>
          </div>
          {['PROCESSING', 'ACTING', 'RESPONDING', 'SPEAKING'].includes(voiceState) && <button type="button" className="cmc-core-cancel" onClick={() => { microphone.cancel(); stopReply(); voicePipeline.interrupt(); setVoiceReply(''); setVoiceResponseId(''); setReplyShouldSpeak(false); }}>Cancel pending request</button>}
          {voiceReply && <p ref={replyRef} className="cmc-core-voice-reply" role="status">{voiceReply}</p>}
          {voiceError && <p role="status">{voiceError}</p>}
          {import.meta.env.DEV && <VoiceDiagnostics
            recognitionAvailable={microphone.supported}
            recognitionState={voiceState}
            voiceMode={fromCoreVoiceMode(preference.mode)}
            lastFinalTranscript={lastFinalTranscript}
            resolvedIntent={diagnosticIntent}
            resolvedDestination={diagnosticDestination}
            lastActionId={lastActionId}
            lastActionAcknowledgement={lastActionAcknowledgement}
            lastRecognitionError={microphone.lastRecognitionError}
          />}
        </div>}
        {atlas && !query && <label className="cmc-atlas-filter">
          Sector
          <select value={sector} onChange={(event) => { setSector(event.target.value); setActive(0); }}>
            <option value="">All sectors</option>
            {ATLAS_SECTORS.map((name) => <option key={name} value={name}>{name}</option>)}
          </select>
        </label>}
        {!atlas && !query && <div className="cmc-core-prompts" aria-label="Suggested questions">
          {onAtlas && <button type="button" onClick={() => { setActive(0); onAtlas(); inputRef.current?.focus(); }}>Browse Star Atlas</button>}
          {adaptivePrompts.map((prompt) => <button key={prompt} type="button" onClick={() => { microphone.cancel(); stopReply(); setVoiceReply(''); setQuery(prompt); setActive(0); inputRef.current?.focus(); }}>{prompt}</button>)}
        </div>}
        {showWhy && decision && (
          <section className="cmc-core-next-step" aria-label={action ? 'Core recommendation' : 'Core guidance'}>
            <div>
              {nextAction && <strong>{decision.content?.title ?? suggestedPage?.title ?? (nextAction.type === 'stay' ? 'Current activity' : 'Uncharted signal')}</strong>}
              {decision.content && nextAction?.type === 'open-route' && <p>Open {suggestedPage?.title ?? 'the destination'} and select this activity there.</p>}
              {decision.content && query.trim() && <p>Matching activity: {decision.content.title}. Open its destination and select it there.</p>}
              {(nextAction || !action) && explanation && <p>{explanation}</p>}
              <details key={JSON.stringify([decision.target, decision.reason, decision.evidence])} className="cmc-core-why">
                <summary>Why this?</summary>
                <p>{explainCoreEvidence(decision)}</p>
              </details>
            </div>
            {nextAction && <button type="button" onClick={acceptNext}>{coreDecisionLabel(decision)}</button>}
            {ratingKey && <div className="cmc-core-feedback" role="group" aria-label="Optional recommendation feedback">
              {rated === ratingKey ? <span role="status">Thanks for your feedback.</span> : <>
                <span>Was this useful?</span>
                <button type="button" onClick={() => rate('helpful')}>Helpful</button>
                <button type="button" onClick={() => rate('not-for-me')}>Not for me</button>
              </>}
            </div>}
          </section>
        )}
        <div className="cmc-palette-list" id={listId} role="listbox" aria-label="Results">
          {!atlas && !query && rows.length > 0 && (
            <p className="cmc-palette-heading"><Clock3 className="h-3 w-3" aria-hidden="true" /> Pick up where you left off</p>
          )}
          {!atlas && !query && rows.length === 0 && !nextAction && (
            <p className="cmc-palette-heading">Choose a suggestion or type to find a pathway</p>
          )}

          {rows.map((page, index) => {
            const range = highlightFor(page);
            const title = page.title;
            return (
              <button
                key={page.id}
                type="button"
                role="option"
                id={`${listId}-${index}`}
                data-row={index}
                aria-selected={index === active}
                className={`cmc-palette-row ${index === active ? 'is-active' : ''}`}
                onPointerEnter={() => setActive(index)}
                onClick={() => choose(page)}
              >
                {atlas && <span className="cmc-atlas-dot" aria-hidden="true" data-charted={charted.has(page.id)} data-sector={corePathLabel(page.id)} />}
                <span className="cmc-palette-row-main">
                  <span className="cmc-palette-row-title">
                    {range
                      ? (<>{title.slice(0, range[0])}<mark>{title.slice(range[0], range[1])}</mark>{title.slice(range[1])}</>)
                      : title}
                  </span>
                  <span className="cmc-palette-row-sub">{atlas ? `${corePathLabel(page.id) ?? groupLabel(page)} · ${charted.has(page.id) ? 'Charted' : 'Uncharted'}` : corePathLabel(page.id) ? `CMC AI Core → ${corePathLabel(page.id)}` : groupLabel(page)}</span>
                  {query && <span className="cmc-core-result-detail">{suggestedPage?.id === page.id && decision?.action
                    ? <><strong>{coreDecisionLabel(decision)}</strong>{explanation ? ` · ${explanation}` : ''}</>
                    : itemHintsByRoute.has(page.id) && itemHintsByRoute.get(page.id)!.toLowerCase() !== page.title.toLowerCase()
                      ? <><strong>Match: {itemHintsByRoute.get(page.id)}</strong> · {page.blurb}</>
                      : page.blurb}</span>}
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-0 transition-opacity" aria-hidden="true" />
              </button>
            );
          })}

          {query && rows.length === 0 && (
            <p className="cmc-palette-empty">
              No catalog match for “{query}”. Try a subject, skill, or tool name.
            </p>
          )}
        </div>

        <div className="cmc-palette-foot" aria-hidden="true">
          <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
          <span><CornerDownLeft className="h-3 w-3" /> open</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
