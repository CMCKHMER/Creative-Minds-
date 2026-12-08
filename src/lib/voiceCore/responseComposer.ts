import { coreSpokenReply, type CoreSpokenContext } from '../coreSpokenReply';
import { getRegisteredVoicePage } from './registries';
import type { VoiceActionAcknowledgement, VoiceMode, VoiceResolution } from './types';

export interface ComposedVoiceResponse { readonly text: string; readonly shouldSpeak: boolean; readonly mode: VoiceMode; }

export function composePendingVoiceResponse(resolution: VoiceResolution, mode: VoiceMode): ComposedVoiceResponse {
  const actionId = resolution.intent.actionId;
  const page = resolution.entities.pageId ? getRegisteredVoicePage(resolution.entities.pageId) : undefined;
  const text = actionId === 'NAVIGATE_PAGE' && page ? `Opening ${page.title}…`
    : actionId === 'NAVIGATE_HOME' || actionId === 'GO_BACK' ? 'Returning home…'
      : actionId === 'CLOSE_PANEL' ? 'Closing the voice panel…'
        : actionId === 'OPEN_HELP' ? 'Checking voice help…'
          : actionId === 'SET_VOICE_MODE' ? 'Updating the voice setting…'
            : actionId === 'STOP_SPEECH' ? 'Stopping speech…'
              : 'Working on your request…';
  return { text, shouldSpeak: false, mode };
}

/** Preserve the rich guided reply while keeping other modes concise and visible. */
export function adaptVoiceResponseLength(text: string, mode: VoiceMode): string {
  // ESSENTIAL preserves the established catalog reply verbatim for compatibility.
  if (mode !== 'SILENT') return text;
  const firstSentence = text.match(/^.*?[.!?](?:\s|$)/)?.[0]?.trim() ?? text.trim();
  const limit = 220;
  if (firstSentence.length <= limit) return firstSentence;
  const cut = firstSentence.slice(0, limit - 1).replace(/\s+\S*$/, '');
  return `${cut.replace(/[.!?]+$/, '')}…`;
}

/** Visible reply text exists for all modes; SILENT suppresses only audio. */
export function composeVoiceResponse(
  transcript: string,
  resolution: VoiceResolution,
  mode: VoiceMode,
  context?: CoreSpokenContext,
  acknowledgement?: VoiceActionAcknowledgement | null,
): ComposedVoiceResponse {
  if (acknowledgement) {
    const text = acknowledgement.safeUserMessage || 'I could not complete that action. You can try again or use the page controls.';
    return {
      text: adaptVoiceResponseLength(text, mode),
      shouldSpeak: acknowledgement.shouldSpeak && mode !== 'SILENT',
      mode,
    };
  }
  let text: string;
  if (resolution.approvedAnswer) text = resolution.approvedAnswer;
  else if (resolution.intent.category === 'SITE_HELP' || resolution.intent.category === 'OPEN_PANEL') {
    text = 'Try asking me to open a known page, describe a page, recommend something, check what is new, or show voice help.';
  } else if (resolution.intent.category === 'SYSTEM_STATUS') {
    text = 'Speech availability depends on your browser and microphone permission. You can type any request here if speech is unavailable.';
  } else if (resolution.intent.category === 'NAVIGATE' && resolution.candidates[0]) {
    text = `${resolution.candidates[0].title} is ready below. Select it to open the page.`;
  } else if (resolution.confidence === 'LOW' || resolution.intent.category === 'UNKNOWN') {
    text = 'I’m not sure what you mean yet. Try naming a page or asking “What can I say?”';
  } else {
    text = coreSpokenReply(transcript, false, { turnIndex: context?.turnIndex });
  }
  return { text: adaptVoiceResponseLength(text, mode), shouldSpeak: mode !== 'SILENT', mode };
}
