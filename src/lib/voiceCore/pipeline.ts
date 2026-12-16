import { createVoiceStateMachine } from './voiceStateMachine';
import { resolveVoiceIntent } from './intentResolver';
import { executeVoiceResolution, type VoiceActionHandler } from './safeExecutor';
import { composePendingVoiceResponse, composeVoiceResponse } from './responseComposer';
import { VOICE_PAGES } from './registries';
import type { VoiceActionAcknowledgement, VoiceActionRequest, VoiceContext, VoiceMode, VoicePage, VoiceState, VoiceTurn } from './types';

export interface VoicePipelineOptions {
  readonly getContext: () => VoiceContext;
  readonly getMode: () => VoiceMode;
  readonly getPages?: () => readonly VoicePage[];
  readonly onStateChange?: (state: VoiceState) => void;
  readonly onAction?: VoiceActionHandler;
  readonly onActionPending?: (request: VoiceActionRequest, resolution: VoiceTurn['resolution'], text: string) => void;
}

/** Final-only turn coordinator. A response is not composed until an action acknowledgement arrives. */
export function createVoicePipeline(options: VoicePipelineOptions) {
  const machine = createVoiceStateMachine(options.onStateChange);
  const seen = new Set<string>();
  let currentContext = options.getContext();
  let turnIndex = 0;
  let requestIndex = 0;
  let generation = 0;
  let active: { generation: number; requestId: string; controller: AbortController } | null = null;

  const supersedeActive = () => {
    generation++;
    active?.controller.abort();
    active = null;
  };
  const interrupt = () => {
    supersedeActive();
    machine.reset();
  };
  const markSpeaking = (requestId: string) => {
    if (active?.requestId === requestId && machine.getState() === 'RESPONDING') machine.transition('SPEAKING');
  };
  const completeResponse = (requestId: string, playbackFailed = false) => {
    if (active?.requestId !== requestId) return false;
    if (machine.getState() === 'SPEAKING' || machine.getState() === 'RESPONDING') {
      machine.transition(playbackFailed ? 'ERROR' : 'SUCCESS');
    } else if (playbackFailed && machine.getState() !== 'ERROR') {
      machine.transition('ERROR', true);
    }
    machine.transition('IDLE', true);
    active = null;
    return true;
  };

  return Object.freeze({
    getState: machine.getState,
    reset: interrupt,
    interrupt,
    startListening() { interrupt(); machine.transition('LISTENING', true); },
    endListening() { if (machine.getState() === 'LISTENING') machine.transition('IDLE'); },
    markSpeaking,
    completeResponse,
    setContext(context: VoiceContext) { currentContext = context; },
    processInterim(transcript: string) { return { displayText: transcript, state: machine.getState() }; },
    async processFinal(input: { transcript: string; recognitionId: string }): Promise<VoiceTurn | null> {
      const originalTranscript = input.transcript.trim();
      const dedupeKey = input.recognitionId || originalTranscript.toLocaleLowerCase();
      if (!originalTranscript || seen.has(dedupeKey)) return null;
      seen.add(dedupeKey);
      if (seen.size > 64) seen.delete(seen.values().next().value as string);

      supersedeActive();
      const activeGeneration = generation;
      const requestId = `cmc-voice-${Date.now()}-${++requestIndex}`;
      const controller = new AbortController();
      active = { generation: activeGeneration, requestId, controller };
      machine.transition('PROCESSING', true);
      const registeredPages = options.getPages?.() ?? VOICE_PAGES;
      const resolution = resolveVoiceIntent(originalTranscript, currentContext, registeredPages);
      const isNoMatch = resolution.confidence === 'LOW' || resolution.intent.category === 'UNKNOWN';
      const needsClarification = !isNoMatch && resolution.candidates.length > 1
        && (resolution.entities.ambiguous === 'true' || resolution.confidence === 'MEDIUM');
      let execution: VoiceActionAcknowledgement | null = null;
      let state: VoiceState;
      if (isNoMatch) {
        state = 'NO_MATCH';
        machine.transition('NO_MATCH', true);
      } else if (needsClarification) {
        state = 'CLARIFYING';
        machine.transition('CLARIFYING', true);
      } else if (resolution.intent.actionId) {
        const provisionalRequest: VoiceActionRequest = Object.freeze({
          requestId: `${requestId}:${resolution.intent.actionId}`,
          actionId: resolution.intent.actionId,
          payload: Object.freeze({
            ...(resolution.entities.pageId ? { pageId: resolution.entities.pageId } : {}),
            ...(resolution.entities.mode ? { mode: resolution.entities.mode } : {}),
          }),
        });
        if (options.onAction) machine.transition('ACTING', true);
        options.onActionPending?.(provisionalRequest, resolution,
          composePendingVoiceResponse(resolution, options.getMode()).text);
        execution = await executeVoiceResolution(resolution, options.onAction, provisionalRequest.requestId, controller.signal, registeredPages);
        if (active?.generation !== activeGeneration || controller.signal.aborted || execution.status === 'CANCELED') return null;
        if (execution.status === 'SUCCESS' || execution.status === 'NO_CHANGE') {
          state = 'SUCCESS';
          machine.transition('SUCCESS', true);
        } else if (execution.status === 'FAILURE') {
          state = 'ERROR';
          machine.transition('ERROR', true);
        } else {
          state = 'RESPONDING';
        }
      } else {
        state = 'RESPONDING';
      }
      if (active?.generation !== activeGeneration || controller.signal.aborted) return null;
      const responseResolution = needsClarification
        ? { ...resolution, approvedAnswer: `Did you mean ${resolution.candidates.slice(0, 2).map((page) => page.title).join(' or ')}?` }
        : resolution;
      machine.transition('RESPONDING', true);
      const composed = composeVoiceResponse(originalTranscript, responseResolution, options.getMode(), {
        turnIndex,
      }, execution);
      turnIndex++;
      return Object.freeze({
        requestId,
        originalTranscript,
        normalizedTranscript: resolution.normalizedTranscript,
        resolution,
        response: composed.text,
        shouldSpeak: composed.shouldSpeak,
        execution,
        acknowledgement: execution ?? undefined,
        state,
        responseId: requestId,
      });
    },
  });
}
