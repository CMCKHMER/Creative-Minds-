import { getRegisteredVoicePage, VOICE_ACTIONS } from './registries';
import type { NexusActionRequest } from './nexusBridge';
import type { VoiceActionAcknowledgement, VoiceActionRequest, VoiceMode, VoicePage } from './types';

/** Hash routing is synchronous, but the app commits its route from hashchange. */
export const APPLICATION_ACTION_TIMEOUT_MS = 4000;
const COMPLETED_REQUEST_LIMIT = 128;

export interface VoiceApplicationOperations {
  getCurrentRoute(): string;
  navigateTo(routeId: string, signal: AbortSignal): Promise<boolean>;
  isVoicePanelOpen(): boolean;
  openVoicePanel?(): boolean;
  closeVoicePanel?(): boolean;
  getVoiceMode?(): VoiceMode;
  setVoiceMode?(mode: VoiceMode): boolean;
  stopSpeaking?(): boolean;
  getVoicePage?(id: string): VoicePage | undefined;
  getNexusDestinations?(): readonly string[];
  performNexusAction?(request: NexusActionRequest, signal: AbortSignal): Promise<boolean>;
}

function ack(
  request: VoiceActionRequest,
  status: VoiceActionAcknowledgement['status'],
  safeUserMessage: string,
  options: Partial<VoiceActionAcknowledgement> = {},
): VoiceActionAcknowledgement {
  return Object.freeze({
    requestId: request.requestId,
    actionId: request.actionId,
    status,
    ok: status === 'SUCCESS' || status === 'NO_CHANGE',
    safeUserMessage,
    shouldSpeak: status !== 'CANCELED',
    returnToIdle: true,
    ...options,
  });
}

function modeName(mode: VoiceMode): string {
  return mode === 'SILENT' ? 'Silent' : mode === 'GUIDED' ? 'Guided' : 'Essential';
}

/**
 * Application boundary for existing registered actions. Every branch either confirms a real
 * state change, reports a no-op, or explicitly returns unavailable. It never receives transcript text.
 */
export function createVoiceApplicationActionHandler(
  operations: VoiceApplicationOperations,
  options: { timeoutMs?: number } = {},
) {
  const timeoutMs = options.timeoutMs ?? APPLICATION_ACTION_TIMEOUT_MS;
  const completed = new Map<string, VoiceActionAcknowledgement>();
  const active = new Set<string>();

  async function perform(request: VoiceActionRequest, signal: AbortSignal): Promise<VoiceActionAcknowledgement> {
    const { actionId, payload } = request;
    if (!VOICE_ACTIONS.has(actionId)) {
      return ack(request, 'UNAVAILABLE', 'That action is not connected yet.', { errorCode: 'UNREGISTERED_ACTION' });
    }
    if (signal.aborted) return ack(request, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });

    if (actionId === 'NAVIGATE_PAGE') {
      const pageId = payload.pageId;
      const page = pageId ? operations.getVoicePage?.(pageId) ?? getRegisteredVoicePage(pageId) : undefined;
      if (!page) {
        return ack(request, 'UNAVAILABLE', 'That destination is not available through voice navigation.', {
          errorCode: 'UNREGISTERED_DESTINATION',
        });
      }
      if (operations.getCurrentRoute() === page.route) {
        return ack(request, 'NO_CHANGE', `You're already on ${page.title}.`, {
          targetId: page.route, resultingContext: { currentRoute: page.route },
        });
      }
      const navigated = await operations.navigateTo(page.route, signal);
      if (signal.aborted) return ack(request, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });
      return navigated
        ? ack(request, 'SUCCESS', page.nexusNodeId
          ? `${page.title} is ready in its existing NEXUS route.`
          : `${page.title} is open.`, { targetId: page.nexusModuleRoute ?? page.nexusNodeId ?? page.route, resultingContext: { currentRoute: page.route } })
        : ack(request, 'FAILURE', `I couldn't open ${page.title}. You can try again or use the navigation menu.`, { errorCode: 'HANDLER_FAILED' });
    }

    if (actionId === 'NAVIGATE_HOME') {
      if (operations.getCurrentRoute() === 'home') {
        return ack(request, 'NO_CHANGE', "You're already at home.", { targetId: 'home', resultingContext: { currentRoute: 'home' } });
      }
      const navigated = await operations.navigateTo('home', signal);
      if (signal.aborted) return ack(request, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });
      return navigated
        ? ack(request, 'SUCCESS', 'The home page is open.', { targetId: 'home', resultingContext: { currentRoute: 'home' } })
        : ack(request, 'FAILURE', "I couldn't return home. You can use the navigation menu.", { errorCode: 'HANDLER_FAILED' });
    }
    if (actionId === 'GO_BACK') {
      return ack(request, 'UNAVAILABLE', 'Back navigation is not connected yet. You can use the browser or site navigation controls.', { errorCode: 'NO_HANDLER' });
    }

    if (actionId === 'OPEN_HELP') {
      if (operations.isVoicePanelOpen()) {
        return ack(request, 'NO_CHANGE', 'Voice help is ready in this panel. Try asking me to open a known page or describe a page.', {
          resultingContext: { activePanel: 'command-palette' },
        });
      }
      const opened = operations.openVoicePanel?.() ?? false;
      return opened
        ? ack(request, 'SUCCESS', 'The voice panel is open.', { resultingContext: { activePanel: 'command-palette' } })
        : ack(request, 'UNAVAILABLE', 'The voice panel cannot be opened from this action.', { errorCode: 'NO_HANDLER' });
    }

    if (actionId === 'CLOSE_PANEL') {
      if (!operations.isVoicePanelOpen()) {
        return ack(request, 'NO_CHANGE', 'The panel is already closed.', { resultingContext: { activePanel: null } });
      }
      const closed = operations.closeVoicePanel?.() ?? false;
      return closed
        ? ack(request, 'SUCCESS', 'The voice panel has been closed.', { shouldSpeak: false, resultingContext: { activePanel: null } })
        : ack(request, 'UNAVAILABLE', 'The panel cannot be closed from this action.', { errorCode: 'NO_HANDLER' });
    }

    if (actionId === 'SET_VOICE_MODE') {
      const requested = payload.mode;
      if (!['ESSENTIAL', 'GUIDED', 'SILENT'].includes(requested ?? '') || !operations.setVoiceMode || !operations.getVoiceMode) {
        return ack(request, 'UNAVAILABLE', 'That voice setting is not connected yet.', { errorCode: 'INVALID_PAYLOAD' });
      }
      const mode = requested as VoiceMode;
      if (operations.getVoiceMode() === mode) {
        return ack(request, 'NO_CHANGE', `Voice responses are already ${modeName(mode)}.`, {
          resultingContext: { speechMuted: mode === 'SILENT' },
        });
      }
      const changed = operations.setVoiceMode(mode);
      return changed
        ? ack(request, 'SUCCESS', `Voice responses are now ${modeName(mode)}.`, { resultingContext: { speechMuted: mode === 'SILENT' } })
        : ack(request, 'FAILURE', 'I could not change the voice response setting.', { errorCode: 'HANDLER_FAILED' });
    }

    if (actionId === 'STOP_SPEECH') {
      if (!operations.stopSpeaking) return ack(request, 'UNAVAILABLE', 'Stopping speech is not connected yet.', { errorCode: 'NO_HANDLER' });
      return operations.stopSpeaking()
        ? ack(request, 'SUCCESS', 'Speech stopped.', { shouldSpeak: false })
        : ack(request, 'NO_CHANGE', 'There is no speech to stop.', { shouldSpeak: false });
    }

    if (actionId === 'LIST_NEXUS_DESTINATIONS') {
      const names = operations.getNexusDestinations?.() ?? [];
      return names.length
        ? ack(request, 'SUCCESS', `CMC NEXUS destinations include ${names.slice(0, 8).join(', ')}${names.length > 8 ? ', and more' : ''}.`)
        : ack(request, 'UNAVAILABLE', 'The live NEXUS destination list is not available right now.', { errorCode: 'NO_HANDLER' });
    }

    if (actionId === 'RESET_NEXUS_GLOBE') {
      const done = await operations.performNexusAction?.({ action: 'reset' }, signal) ?? false;
      if (signal.aborted) return ack(request, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });
      return done
        ? ack(request, 'SUCCESS', 'The NEXUS globe view has been reset.')
        : ack(request, 'UNAVAILABLE', 'The NEXUS globe is not available to reset on this page.', { errorCode: 'NO_HANDLER' });
    }

    if (['PREVIEW_NEXUS_DESTINATION', 'HIGHLIGHT_NEXUS_DESTINATION', 'NAVIGATE_NEXUS_DESTINATION'].includes(actionId)) {
      const pageId = payload.pageId;
      const page = pageId ? operations.getVoicePage?.(pageId) ?? getRegisteredVoicePage(pageId) : undefined;
      if (!page?.nexusNodeId || page.nexusNodeId !== payload.destinationId) {
        return ack(request, 'UNAVAILABLE', 'That destination is not available in the live NEXUS registry.', { errorCode: 'UNREGISTERED_DESTINATION' });
      }
      const action: NexusActionRequest['action'] = actionId === 'PREVIEW_NEXUS_DESTINATION' ? 'preview'
        : actionId === 'HIGHLIGHT_NEXUS_DESTINATION' ? 'highlight' : 'navigate';
      const done = await operations.performNexusAction?.({ action, destinationId: page.nexusNodeId, route: page.route }, signal) ?? false;
      if (signal.aborted) return ack(request, 'CANCELED', 'Action canceled.', { errorCode: 'INTERRUPTED' });
      if (!done) return ack(request, 'UNAVAILABLE', 'The NEXUS globe is not available for that action right now.', { errorCode: 'NO_HANDLER' });
      const safeUserMessage = action === 'preview' ? `${page.title} is displayed in its NEXUS destination card.`
        : action === 'highlight' ? `${page.title} is highlighted on the NEXUS globe.`
          : `The existing NEXUS route for ${page.title} has been activated.`;
      return ack(request, 'SUCCESS', safeUserMessage, { targetId: page.nexusNodeId });
    }

    return ack(request, 'UNAVAILABLE', 'That action is not connected yet.', { errorCode: 'NO_HANDLER' });
  }

  return async (request: VoiceActionRequest, externalSignal: AbortSignal): Promise<VoiceActionAcknowledgement> => {
    if (!request.requestId || completed.has(request.requestId) || active.has(request.requestId)) {
      return ack(request, 'CANCELED', 'This request was already handled.', { shouldSpeak: false, errorCode: 'INTERRUPTED' });
    }
    if (!VOICE_ACTIONS.has(request.actionId)) {
      return ack(request, 'UNAVAILABLE', 'That action is not connected yet.', { errorCode: 'UNREGISTERED_ACTION' });
    }
    active.add(request.requestId);
    const controller = new AbortController();
    let timeout: ReturnType<typeof setTimeout> | null = null;
    let removeAbortListener = () => {};
    const aborted = new Promise<VoiceActionAcknowledgement>((resolve) => {
      const onAbort = () => {
        controller.abort();
        resolve(ack(request, 'CANCELED', 'Action canceled.', { shouldSpeak: false, errorCode: 'INTERRUPTED' }));
      };
      if (externalSignal.aborted) onAbort();
      else {
        externalSignal.addEventListener('abort', onAbort, { once: true });
        removeAbortListener = () => externalSignal.removeEventListener('abort', onAbort);
      }
    });
    const timedOut = new Promise<VoiceActionAcknowledgement>((resolve) => {
      timeout = setTimeout(() => {
        controller.abort();
        resolve(ack(request, 'FAILURE', 'I could not complete that action in time. You can try again or use the page controls.', { errorCode: 'ACTION_TIMEOUT' }));
      }, timeoutMs);
    });
    try {
      const result = await Promise.race([perform(request, controller.signal), aborted, timedOut]);
      if (result.status !== 'CANCELED' && result.errorCode !== 'ACTION_TIMEOUT') {
        completed.set(request.requestId, result);
        if (completed.size > COMPLETED_REQUEST_LIMIT) completed.delete(completed.keys().next().value as string);
      }
      return result;
    } catch {
      const failure = ack(request, 'FAILURE', 'I could not complete that action. You can try again or use the page controls.', { errorCode: 'HANDLER_FAILED' });
      completed.set(request.requestId, failure);
      return failure;
    } finally {
      active.delete(request.requestId);
      if (timeout !== null) clearTimeout(timeout);
      removeAbortListener();
    }
  };
}
