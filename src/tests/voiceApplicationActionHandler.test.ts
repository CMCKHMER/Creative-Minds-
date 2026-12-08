import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVoiceApplicationActionHandler, APPLICATION_ACTION_TIMEOUT_MS, type VoiceApplicationOperations } from '../lib/voiceCore/applicationActionHandler';
import { createVoicePipeline } from '../lib/voiceCore/pipeline';
import type { VoiceActionRequest, VoiceContext, VoiceMode } from '../lib/voiceCore/types';

const context: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: 'command-palette',
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [],
  speechMuted: false, recentIntent: null, recentDestination: null, lastClarification: null,
};

function request(actionId: VoiceActionRequest['actionId'], payload: Record<string, string> = {}, requestId = 'test-request'): VoiceActionRequest {
  return { actionId, payload, requestId };
}
function operations(overrides: Partial<VoiceApplicationOperations> = {}) {
  let route = 'home';
  let panelOpen = true;
  let mode: VoiceMode = 'ESSENTIAL';
  const navigateTo = vi.fn(async (next: string, signal: AbortSignal) => {
    if (signal.aborted) return false;
    route = next;
    return true;
  });
  const base: VoiceApplicationOperations = {
    getCurrentRoute: () => route,
    navigateTo,
    isVoicePanelOpen: () => panelOpen,
    openVoicePanel: () => { panelOpen = true; return true; },
    closeVoicePanel: () => { panelOpen = false; return true; },
    getVoiceMode: () => mode,
    setVoiceMode: (next) => { mode = next; return true; },
    stopSpeaking: () => true,
  };
  return { ops: { ...base, ...overrides }, navigateTo, setRoute: (value: string) => { route = value; }, setPanel: (value: boolean) => { panelOpen = value; }, getMode: () => mode };
}
function ack(requestId: string, actionId: VoiceActionRequest['actionId'], safeUserMessage = 'Done.') {
  return { requestId, actionId, status: 'SUCCESS' as const, ok: true, safeUserMessage, shouldSpeak: true, returnToIdle: true };
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

afterEach(() => vi.useRealTimers());

describe('acknowledging application action handler', () => {
  it('navigates only to a registered destination and acknowledges the resulting route', async () => {
    const fixture = operations();
    const handler = createVoiceApplicationActionHandler(fixture.ops);
    const result = await handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }), new AbortController().signal);
    expect(fixture.navigateTo).toHaveBeenCalledWith('pricing', expect.any(AbortSignal));
    expect(result).toMatchObject({ status: 'SUCCESS', targetId: 'pricing', resultingContext: { currentRoute: 'pricing' }, safeUserMessage: 'Pricing is open.' });
  });

  it('reports navigation failure honestly and never forwards an unregistered destination', async () => {
    const fixture = operations();
    const navigateTo = vi.fn(async () => false);
    const handler = createVoiceApplicationActionHandler({ ...fixture.ops, navigateTo });
    const failed = await handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }, 'failed'), new AbortController().signal);
    expect(failed).toMatchObject({ status: 'FAILURE', errorCode: 'HANDLER_FAILED', safeUserMessage: expect.stringMatching(/couldn't open Pricing/) });
    const invalid = await handler(request('NAVIGATE_PAGE', { pageId: 'javascript:alert(1)' }, 'invalid'), new AbortController().signal);
    expect(invalid).toMatchObject({ status: 'UNAVAILABLE', errorCode: 'UNREGISTERED_DESTINATION' });
    expect(navigateTo).toHaveBeenCalledTimes(1);
  });

  it('returns a no-state-change acknowledgement when already at the destination', async () => {
    const fixture = operations(); fixture.setRoute('pricing');
    const result = await createVoiceApplicationActionHandler(fixture.ops)(request('NAVIGATE_PAGE', { pageId: 'pricing' }), new AbortController().signal);
    expect(result).toMatchObject({ status: 'NO_CHANGE', targetId: 'pricing', safeUserMessage: "You're already on Pricing." });
    expect(fixture.navigateTo).not.toHaveBeenCalled();
  });

  it('acknowledges opening and closing the voice panel, and reports panel no-ops', async () => {
    const fixture = operations(); fixture.setPanel(false);
    const handler = createVoiceApplicationActionHandler(fixture.ops);
    expect(await handler(request('OPEN_HELP', {}, 'open'), new AbortController().signal)).toMatchObject({ status: 'SUCCESS', resultingContext: { activePanel: 'command-palette' } });
    expect(await handler(request('CLOSE_PANEL', {}, 'close'), new AbortController().signal)).toMatchObject({ status: 'SUCCESS', shouldSpeak: false, resultingContext: { activePanel: null } });
    expect(await handler(request('CLOSE_PANEL', {}, 'closed'), new AbortController().signal)).toMatchObject({ status: 'NO_CHANGE', safeUserMessage: 'The panel is already closed.' });
  });

  it('reports an already-open help panel as no state change', async () => {
    const fixture = operations();
    const result = await createVoiceApplicationActionHandler(fixture.ops)(request('OPEN_HELP'), new AbortController().signal);
    expect(result).toMatchObject({ status: 'NO_CHANGE', safeUserMessage: expect.stringContaining('Voice help is ready') });
  });

  it('changes voice mode only to a recognized setting and stops speech only when active', async () => {
    const fixture = operations();
    const handler = createVoiceApplicationActionHandler(fixture.ops);
    expect(await handler(request('SET_VOICE_MODE', { mode: 'SILENT' }, 'mute'), new AbortController().signal)).toMatchObject({ status: 'SUCCESS', resultingContext: { speechMuted: true } });
    expect(fixture.getMode()).toBe('SILENT');
    expect(await handler(request('STOP_SPEECH'), new AbortController().signal)).toMatchObject({ status: 'SUCCESS', shouldSpeak: false });
    const unavailable = await handler(request('SET_VOICE_MODE', { mode: 'UNSAFE' }, 'bad-mode'), new AbortController().signal);
    expect(unavailable).toMatchObject({ status: 'UNAVAILABLE', errorCode: 'INVALID_PAYLOAD' });
  });

  it('returns unavailable rather than pretending unsupported registered actions work', async () => {
    const fixture = operations({ stopSpeaking: undefined });
    const result = await createVoiceApplicationActionHandler(fixture.ops)(request('READ_PAGE_SUMMARY'), new AbortController().signal);
    expect(result).toMatchObject({ status: 'UNAVAILABLE', safeUserMessage: 'That action is not connected yet.' });
  });

  it('rejects duplicate completed or concurrent request IDs without repeating the operation', async () => {
    const fixture = operations();
    const handler = createVoiceApplicationActionHandler(fixture.ops);
    const first = await handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }, 'same'), new AbortController().signal);
    const duplicate = await handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }, 'same'), new AbortController().signal);
    expect(first.status).toBe('SUCCESS');
    expect(duplicate).toMatchObject({ status: 'CANCELED', shouldSpeak: false });
    expect(fixture.navigateTo).toHaveBeenCalledTimes(1);
  });

  it('acknowledges cancellation from an interrupted application action and suppresses late completion', async () => {
    const delayed = deferred<boolean>();
    const controller = new AbortController();
    const fixture = operations();
    const navigateTo = vi.fn(() => delayed.promise);
    const handler = createVoiceApplicationActionHandler({ ...fixture.ops, navigateTo });
    const waiting = handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }, 'cancelled'), controller.signal);
    await Promise.resolve();
    controller.abort();
    expect(await waiting).toMatchObject({ status: 'CANCELED', shouldSpeak: false, errorCode: 'INTERRUPTED' });
    delayed.resolve(true);
    expect(navigateTo).toHaveBeenCalledOnce();
  });

  it('times out a silent application action, aborts it, and returns a safe failure', async () => {
    vi.useFakeTimers();
    const deferredAction = deferred<boolean>();
    let receivedSignal: AbortSignal | undefined;
    const fixture = operations({ navigateTo: vi.fn((_route: string, signal: AbortSignal) => { receivedSignal = signal; return deferredAction.promise; }) });
    const handler = createVoiceApplicationActionHandler(fixture.ops, { timeoutMs: 15 });
    const waiting = handler(request('NAVIGATE_PAGE', { pageId: 'pricing' }), new AbortController().signal);
    await vi.advanceTimersByTimeAsync(15);
    const result = await waiting;
    expect(result).toMatchObject({ status: 'FAILURE', errorCode: 'ACTION_TIMEOUT', safeUserMessage: expect.stringMatching(/in time/) });
    expect(receivedSignal?.aborted).toBe(true);
    deferredAction.resolve(false);
    expect(APPLICATION_ACTION_TIMEOUT_MS).toBe(4000);
  });

  it('cancels an interrupted action and prevents its late acknowledgement replacing a newer turn', async () => {
    const delayed = deferred<ReturnType<typeof ack>>();
    const resolutions: string[] = [];
    const pipeline = createVoicePipeline({
      getContext: () => context, getMode: () => 'ESSENTIAL',
      onAction: async (action) => { resolutions.push(action.requestId); return delayed.promise; },
    });
    pipeline.startListening();
    const older = pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'old' });
    await Promise.resolve();
    expect(pipeline.getState()).toBe('ACTING');
    pipeline.startListening();
    const newer = pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'new' });
    await Promise.resolve();
    delayed.resolve(ack(resolutions[1], 'NAVIGATE_PAGE', 'Pricing is open.'));
    const [oldTurn, newTurn] = await Promise.all([older, newer]);
    expect(oldTurn).toBeNull();
    expect(newTurn?.response).toBe('Pricing is open.');
    expect(pipeline.getState()).toBe('RESPONDING');
  });

  it('runs a real registered navigation acknowledgement through the complete voice pipeline', async () => {
    let currentRoute = 'home';
    const handler = createVoiceApplicationActionHandler({
      getCurrentRoute: () => currentRoute,
      navigateTo: async (route, signal) => { if (signal.aborted) return false; currentRoute = route; return true; },
      isVoicePanelOpen: () => true,
      closeVoicePanel: () => true,
    });
    const pipeline = createVoicePipeline({
      getContext: () => ({ ...context, currentRoute }), getMode: () => 'ESSENTIAL', onAction: handler,
    });
    const turn = await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'real-route-pipeline' });
    expect(currentRoute).toBe('pricing');
    expect(turn).toMatchObject({
      state: 'SUCCESS', response: 'Pricing is open.', shouldSpeak: true,
      acknowledgement: { status: 'SUCCESS', targetId: 'pricing', resultingContext: { currentRoute: 'pricing' } },
    });
    expect(turn?.acknowledgement?.requestId).toBe(turn?.execution?.requestId);
    pipeline.completeResponse(turn!.responseId);
    expect(pipeline.getState()).toBe('IDLE');
  });

  it('does not compose or speak success before acknowledgement, then follows the full idle lifecycle', async () => {
    const delayed = deferred<ReturnType<typeof ack>>();
    const pending: string[] = [];
    const states: string[] = [];
    const pipeline = createVoicePipeline({
      getContext: () => context, getMode: () => 'ESSENTIAL', onStateChange: state => states.push(state),
      onActionPending: (_request, _resolution, text) => pending.push(text),
      onAction: (action) => delayed.promise.then(() => ack(action.requestId, action.actionId, 'Pricing is open.')),
    });
    pipeline.startListening();
    const waiting = pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'ack-order' });
    await Promise.resolve();
    expect(pending).toEqual(['Opening Pricing…']);
    expect(pipeline.getState()).toBe('ACTING');
    let settled = false; void waiting.then(() => { settled = true; });
    await Promise.resolve();
    expect(settled).toBe(false);
    delayed.resolve(ack('ack-order:NAVIGATE_PAGE', 'NAVIGATE_PAGE', 'Pricing is open.'));
    const turn = await waiting;
    expect(turn).toMatchObject({ response: 'Pricing is open.', shouldSpeak: true, acknowledgement: { status: 'SUCCESS' } });
    expect(states).toEqual(['LISTENING', 'PROCESSING', 'ACTING', 'SUCCESS', 'RESPONDING']);
    pipeline.markSpeaking(turn!.responseId);
    expect(pipeline.getState()).toBe('SPEAKING');
    pipeline.completeResponse(turn!.responseId);
    expect(states.slice(-2)).toEqual(['SUCCESS', 'IDLE']);
    expect(pipeline.getState()).toBe('IDLE');
  });

  it('composes muted action responses visually without requesting speech', async () => {
    const delayed = deferred<ReturnType<typeof ack>>();
    const pipeline = createVoicePipeline({
      getContext: () => context, getMode: () => 'SILENT',
      onAction: action => delayed.promise.then(() => ack(action.requestId, action.actionId, 'Pricing is open.')),
    });
    const waiting = pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'silent-action' });
    await Promise.resolve();
    delayed.resolve(ack('silent-action:NAVIGATE_PAGE', 'NAVIGATE_PAGE', 'Pricing is open.'));
    const turn = await waiting;
    expect(turn).toMatchObject({ response: 'Pricing is open.', shouldSpeak: false });
    pipeline.completeResponse(turn!.responseId);
    expect(pipeline.getState()).toBe('IDLE');
  });
});
