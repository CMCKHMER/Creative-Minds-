import { SPEAKING_PRACTICE } from './coreSearch';
import { findPage, TEACHER_COMMAND_CENTER_ROUTE } from './sitePages';

export type UniverseEventType =
  | 'destination_selected' | 'destination_entered' | 'destination_locked' | 'destination_unlocked'
  | 'lesson_started' | 'lesson_completed' | 'assessment_completed' | 'achievement_unlocked'
  | 'artifact_discovered' | 'unknown_signal_discovered' | 'recommendation_accepted' | 'recommendation_dismissed';
export type UniverseEventSource = 'map' | 'app' | 'core' | 'atlas' | 'bridge' | 'standalone' | 'progress' | 'expedition' | 'lesson' | 'assessment';
export interface UniverseInteraction { type: UniverseEventType; target: string; source: UniverseEventSource }
export type RecordedInteraction = Readonly<UniverseInteraction & { at: number }>;
export interface UniverseContext {
  readonly latest: RecordedInteraction | null;
  readonly lastSelected: RecordedInteraction | null;
  readonly lastEntered: RecordedInteraction | null;
  readonly recent: readonly RecordedInteraction[];
}
interface UniverseRuntime {
  publish: (event: UniverseInteraction, captureMemory?: boolean) => boolean;
  getSnapshot: () => UniverseContext;
  takeStandalone?: (owner: string | null) => readonly RecordedInteraction[];
  subscribe: (listener: (event?: RecordedInteraction, captureMemory?: boolean) => void) => () => void;
}
declare global { interface Window { CMCUniverseInteractions?: UniverseRuntime } }
const emptyContext: UniverseContext = Object.freeze({ latest: null, lastSelected: null, lastEntered: null, recent: Object.freeze([]) });
const runtime = () => typeof window === 'undefined' ? undefined : window.CMCUniverseInteractions;

export function reportUniverse(type: UniverseEventType, target: string, source: UniverseEventSource, captureMemory = true) {
  runtime()?.publish({ type, target, source }, captureMemory);
}
/** Read-only Core context. Never use a snapshot to make access decisions. */
export const takeStandaloneInteractions = (owner: string | null) => runtime()?.takeStandalone?.(owner) ?? [];
export const getCoreInteractionContext = () => runtime()?.getSnapshot() ?? emptyContext;
export const subscribeCoreInteractions = (listener: (event?: RecordedInteraction, captureMemory?: boolean) => void) => runtime()?.subscribe(listener) ?? (() => {});

export function universeRoute(target: string) {
  if (target === TEACHER_COMMAND_CENTER_ROUTE || target === SPEAKING_PRACTICE.id) return target;
  return findPage(target)?.id === target ? target : null;
}

// Only the same-origin, registered iframe can forward these map observations.
// The renderer attaches no untrusted metadata and cannot report arrivals.
const mapTypes = new Set(['destination_selected', 'destination_locked', 'destination_unlocked', 'artifact_discovered', 'unknown_signal_discovered']);
export function reportMapInteraction(raw: unknown) {
  if (typeof raw !== 'object' || raw === null) return;
  const { action, target } = raw as { action?: unknown; target?: unknown };
  if (typeof action !== 'string' || !mapTypes.has(action) || typeof target !== 'string') return;
  reportUniverse(action as UniverseEventType, target, 'map');
}

/** A single DOM gesture can use both an anchor and a React navigation handler. */
const selectedThisTurn = new Set<string>();
export function selectUniverseRoute(id: string, source: UniverseEventSource = 'app') {
  if (!universeRoute(id) || selectedThisTurn.has(id)) return;
  selectedThisTurn.add(id);
  queueMicrotask(() => selectedThisTurn.delete(id));
  reportUniverse('destination_selected', id, source);
}
