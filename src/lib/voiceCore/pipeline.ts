import { createVoiceStateMachine } from './voiceStateMachine';
import { resolveVoiceIntent } from './intentResolver';
import { executeVoiceResolution, type VoiceActionHandler } from './safeExecutor';
import { composeVoiceResponse } from './responseComposer';
import type { VoiceContext, VoiceMode, VoiceState, VoiceTurn } from './types';

export interface VoicePipelineOptions {
  readonly getContext: () => VoiceContext;
  readonly getMode: () => VoiceMode;
  readonly onStateChange?: (state: VoiceState) => void;
  readonly onAction?: VoiceActionHandler;
}

/** Stateful turn coordinator. Interim text is presentation-only; only finalized unique turns enter here. */
export function createVoicePipeline(options: VoicePipelineOptions) {
  const machine = createVoiceStateMachine(options.onStateChange);
  const seen = new Set<string>();
  let currentContext = options.getContext();
  let turnIndex = 0;

  return Object.freeze({
    getState: machine.getState,
    reset: machine.reset,
    setContext(context: VoiceContext) { currentContext = context; },
    processInterim(transcript: string) { return { displayText: transcript, state: machine.getState() }; },
    async processFinal(input: { transcript: string; recognitionId: string }): Promise<VoiceTurn | null> {
      const originalTranscript = input.transcript.trim();
      const dedupeKey = input.recognitionId || originalTranscript.toLocaleLowerCase();
      if (!originalTranscript || seen.has(dedupeKey)) return null;
      seen.add(dedupeKey);
      if (seen.size > 64) seen.delete(seen.values().next().value as string);
      machine.transition('PROCESSING', true);
      const resolution = resolveVoiceIntent(originalTranscript, currentContext);
      const isNoMatch = resolution.confidence === 'LOW' || resolution.intent.category === 'UNKNOWN';
      const needsClarification = !isNoMatch && resolution.candidates.length > 1
        && (resolution.entities.ambiguous === 'true' || resolution.confidence === 'MEDIUM');
      let execution = null;
      let state: VoiceState;
      if (isNoMatch) {
        machine.transition('NO_MATCH');
        state = 'NO_MATCH';
      } else if (needsClarification) {
        machine.transition('CLARIFYING');
        state = 'CLARIFYING';
      } else if (resolution.intent.actionId && options.onAction) {
        machine.transition('ACTING');
        execution = await executeVoiceResolution(resolution, options.onAction);
        machine.transition(execution.ok ? 'SUCCESS' : 'ERROR');
        state = execution.ok ? 'SUCCESS' : 'ERROR';
      } else {
        machine.transition('RESPONDING');
        state = 'RESPONDING';
      }
      const responseResolution = needsClarification
        ? { ...resolution, approvedAnswer: `Did you mean ${resolution.candidates.slice(0, 2).map((page) => page.title).join(' or ')}?` }
        : execution && !execution.ok
          ? { ...resolution, approvedAnswer: 'I could not complete that action. You can try again or use the page controls.' }
          : resolution;
      const composed = composeVoiceResponse(originalTranscript, responseResolution, options.getMode(), {
        turnIndex,
      });
      machine.transition('RESPONDING', true);
      if (state !== 'RESPONDING') machine.transition(state, true);
      turnIndex++;
      return Object.freeze({
        originalTranscript,
        normalizedTranscript: resolution.normalizedTranscript,
        resolution,
        response: composed.text,
        execution,
        state,
        responseId: `voice-${Date.now()}-${turnIndex}`,
      });
    },
  });
}
