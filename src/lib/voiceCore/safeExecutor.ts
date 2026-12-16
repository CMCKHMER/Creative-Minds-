import { VOICE_ACTIONS, VOICE_PAGES, getRegisteredVoicePage } from './registries';
import type { VoiceActionAcknowledgement, VoiceActionId, VoiceActionRequest, VoicePage, VoiceResolution } from './types';

export type VoiceActionHandler = (request: VoiceActionRequest, signal: AbortSignal) => Promise<VoiceActionAcknowledgement>;

function acknowledgement(
  requestId: string,
  actionId: VoiceActionId | null,
  status: VoiceActionAcknowledgement['status'],
  safeUserMessage: string,
  options: Partial<VoiceActionAcknowledgement> = {},
): VoiceActionAcknowledgement {
  return Object.freeze({
    requestId, actionId, status, ok: status === 'SUCCESS' || status === 'NO_CHANGE',
    safeUserMessage, shouldSpeak: status !== 'CANCELED', returnToIdle: true,
    ...options,
  });
}

/** Validate the action and its data before handing it to the acknowledging application boundary. */
export async function executeVoiceResolution(
  resolution: VoiceResolution,
  handler?: VoiceActionHandler,
  requestId = `voice-action-${Date.now()}`,
  signal: AbortSignal = new AbortController().signal,
  registeredPages: readonly VoicePage[] = VOICE_PAGES,
): Promise<VoiceActionAcknowledgement> {
  const actionId = resolution.intent.actionId;
  if (!actionId || !VOICE_ACTIONS.has(actionId)) {
    return acknowledgement(requestId, actionId ?? null, 'UNAVAILABLE', 'That action is not connected yet.', { errorCode: 'UNREGISTERED_ACTION' });
  }
  if (resolution.requiresConfirmation) {
    return acknowledgement(requestId, actionId, 'CLARIFICATION_REQUIRED', 'Please confirm before I do that.');
  }
  const pageId = resolution.entities.pageId;
  const page = pageId ? registeredPages.find((candidate) => candidate.id === pageId) ?? getRegisteredVoicePage(pageId) : undefined;
  const pageAction = actionId === 'NAVIGATE_PAGE' || actionId === 'PREVIEW_NEXUS_DESTINATION'
    || actionId === 'HIGHLIGHT_NEXUS_DESTINATION' || actionId === 'NAVIGATE_NEXUS_DESTINATION';
  if (pageAction && !page) {
    return acknowledgement(requestId, actionId, 'UNAVAILABLE', 'I could not match that request to a registered CMC destination.', {
      errorCode: 'UNREGISTERED_DESTINATION',
    });
  }
  if (actionId === 'NAVIGATE_PAGE' && !page?.route) {
    return acknowledgement(requestId, actionId, 'UNAVAILABLE', 'That destination is not available through voice navigation.', {
      errorCode: 'UNREGISTERED_DESTINATION',
    });
  }
  if (['PREVIEW_NEXUS_DESTINATION', 'HIGHLIGHT_NEXUS_DESTINATION', 'NAVIGATE_NEXUS_DESTINATION'].includes(actionId)
    && (!page?.nexusNodeId || !/^[a-z0-9][a-z0-9-]{0,79}$/.test(page.nexusNodeId))) {
    return acknowledgement(requestId, actionId, 'UNAVAILABLE', 'That Nexus destination is not registered in the live globe.', {
      errorCode: 'UNREGISTERED_DESTINATION',
    });
  }
  if (actionId === 'SET_VOICE_MODE'
    && !['SILENT', 'ESSENTIAL', 'GUIDED'].includes(resolution.entities.mode ?? '')) {
    return acknowledgement(requestId, actionId, 'UNAVAILABLE', 'That voice setting is not available.', { errorCode: 'INVALID_PAYLOAD' });
  }
  if (!handler) {
    return acknowledgement(requestId, actionId, 'UNAVAILABLE', 'That action is not connected yet.', { errorCode: 'NO_HANDLER' });
  }
  if (signal.aborted) return acknowledgement(requestId, actionId, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });

  const payload: Record<string, string> = {};
  if (page && pageAction) payload.pageId = page.id;
  if (page?.nexusNodeId && pageAction) payload.destinationId = page.nexusNodeId;
  if (page?.nexusModuleRoute && actionId === 'NAVIGATE_PAGE') payload.route = page.nexusModuleRoute;
  if (page?.route && actionId === 'NAVIGATE_NEXUS_DESTINATION') payload.route = page.route;
  if (actionId === 'SET_VOICE_MODE') payload.mode = resolution.entities.mode;
  const request: VoiceActionRequest = Object.freeze({ requestId, actionId, payload: Object.freeze(payload) });
  try {
    const result = await handler(request, signal);
    if (signal.aborted) return acknowledgement(requestId, actionId, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });
    if (!result || result.requestId !== requestId || result.actionId !== actionId) {
      return acknowledgement(requestId, actionId, 'FAILURE', 'I could not complete that action. You can try again or use the page controls.', { errorCode: 'HANDLER_FAILED' });
    }
    return result;
  } catch {
    return acknowledgement(requestId, actionId, 'FAILURE', 'I could not complete that action. You can try again or use the page controls.', { errorCode: 'HANDLER_FAILED' });
  }
}
