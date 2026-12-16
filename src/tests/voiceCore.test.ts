import { describe, expect, it, vi } from 'vitest';
import { createVoicePipeline } from '../lib/voiceCore/pipeline';
import { resolveVoiceIntent } from '../lib/voiceCore/intentResolver';
import { executeVoiceResolution } from '../lib/voiceCore/safeExecutor';
import { composeVoiceResponse } from '../lib/voiceCore/responseComposer';
import { fromCoreVoiceMode, toCoreVoiceMode } from '../lib/voiceCore/modeAdapter';
import { adaptVoiceResponseLength } from '../lib/voiceCore/responseComposer';
import { normalizeVoiceTranscript, preserveOriginalTranscript } from '../lib/voiceCore/normalization';
import { getVoiceResources } from '../lib/voiceCore/languageResources';
import type { VoiceActionAcknowledgement, VoiceActionRequest, VoiceContext } from '../lib/voiceCore/types';

function acknowledged(request: VoiceActionRequest, status: VoiceActionAcknowledgement['status'] = 'SUCCESS', targetId?: string): VoiceActionAcknowledgement {
  return {
    requestId: request.requestId, actionId: request.actionId, status,
    ok: status === 'SUCCESS' || status === 'NO_CHANGE', targetId,
    safeUserMessage: status === 'SUCCESS' ? 'Pricing is open.' : 'I could not complete that action.',
    shouldSpeak: status !== 'CANCELED', returnToIdle: true,
  };
}

const context: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: null,
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [],
  speechMuted: true, recentIntent: null, recentDestination: null, lastClarification: null,
};

describe('CMC Voice Core pipeline', () => {
  it('keeps interim transcripts display-only and processes one final transcript once', async () => {
    const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request, 'SUCCESS', 'pricing'));
    const pipeline = createVoicePipeline({ getContext: () => context, getMode: () => 'SILENT', onAction: handler });
    expect(pipeline.processInterim('open pricing')).toMatchObject({ displayText: 'open pricing', state: 'IDLE' });
    expect(handler).not.toHaveBeenCalled();
    const turn = await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'rec-1' });
    expect(turn).toMatchObject({ originalTranscript: 'open pricing', normalizedTranscript: 'open pricing', state: 'SUCCESS', execution: { ok: true, targetId: 'pricing' } });
    expect(turn?.response).toBe('Pricing is open.');
    expect(turn?.shouldSpeak).toBe(false);
    expect(pipeline.getState()).toBe('RESPONDING');
    pipeline.completeResponse(turn!.responseId);
    expect(pipeline.getState()).toBe('IDLE');
    expect(await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'rec-1' })).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('routes natural navigation variations and uses approved page descriptions for questions', () => {
    for (const request of ['open pricing', 'go to pricing', 'take me to the reading room']) {
      const result = resolveVoiceIntent(request, context);
      expect(result.intent.category, request).toBe('NAVIGATE');
      expect(result.entities.pageId, request).toBeTruthy();
    }
    const preview = resolveVoiceIntent('show me games', context);
    expect(preview.intent.id).toBe('unknown');
    expect(preview.approvedAnswer).toContain('registered CMC destinations');
    expect(resolveVoiceIntent('what is in the reading room', context).approvedAnswer).toContain('Reading room:');
    expect(resolveVoiceIntent('run some arbitrary javascript', context).intent.category).toBe('UNKNOWN');
  });

  it('asks for a missing destination instead of attempting an unsafe incomplete navigation', async () => {
    const result = resolveVoiceIntent('open', context);
    expect(result.intent.category).toBe('UNKNOWN');
    expect(result.confidence).toBe('LOW');
    expect(result.approvedAnswer).toMatch(/Which CMC destination should I open/);
    const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request));
    const pipeline = createVoicePipeline({ getContext: () => context, getMode: () => 'SILENT', onAction: handler });
    const turn = await pipeline.processFinal({ transcript: 'open', recognitionId: 'incomplete-open' });
    expect(turn).toMatchObject({ state: 'NO_MATCH', response: expect.stringMatching(/Which CMC destination should I open/) });
    expect(handler).not.toHaveBeenCalled();
  });

  it('executes close-panel only when registered and acknowledged', async () => {
    const result = resolveVoiceIntent('close the voice panel', context);
    const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request));
    expect(await executeVoiceResolution(result, handler)).toMatchObject({ ok: true, actionId: 'CLOSE_PANEL' });
    expect(handler.mock.calls[0][0]).toMatchObject({ actionId: 'CLOSE_PANEL', payload: {} });
  });

  it('resolves short-lived explicit references only to a registered recent destination', () => {
    const contextual = { ...context, recentDestination: 'library' };
    expect(resolveVoiceIntent('take me there', contextual)).toMatchObject({
      intent: { category: 'NAVIGATE' }, entities: { pageId: 'library' }, confidence: 'HIGH',
    });
    expect(resolveVoiceIntent('take me there', { ...context, recentDestination: 'javascript:alert(1)' }).entities.pageId).toBeUndefined();
  });

  it('clarifies close matches rather than guessing between similar pages', () => {
    const result = resolveVoiceIntent('open teacher', context);
    expect(result.candidates.length).toBeGreaterThan(1);
    const pipeline = createVoicePipeline({ getContext: () => context, getMode: () => 'SILENT' });
    return pipeline.processFinal({ transcript: 'open teacher', recognitionId: 'similar-pages' }).then((turn) => {
      expect(turn?.state).toBe('CLARIFYING');
      expect(turn?.response).toMatch(/Did you mean/);
    });
  });

  it('requires action acknowledgement and never executes an unregistered route', async () => {
    const result = resolveVoiceIntent('open pricing', context);
    const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request, 'FAILURE'));
    expect(await executeVoiceResolution({ ...result, entities: { pageId: 'javascript:alert(1)' } }, handler)).toMatchObject({ ok: false, status: 'UNAVAILABLE', errorCode: 'UNREGISTERED_DESTINATION' });
    expect(handler).not.toHaveBeenCalled();
    expect(await executeVoiceResolution(result, handler)).toMatchObject({ ok: false, status: 'FAILURE', requestId: expect.any(String) });
    const confirmation = await executeVoiceResolution({ ...result, requiresConfirmation: true }, handler);
    expect(confirmation).toMatchObject({ status: 'CLARIFICATION_REQUIRED', ok: false, safeUserMessage: 'Please confirm before I do that.' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('always returns visible text in SILENT mode and adapts legacy GUIDE preference safely', () => {
    const result = resolveVoiceIntent('what can I say', context);
    expect(composeVoiceResponse('what can I say', result, 'SILENT')).toMatchObject({ shouldSpeak: false, text: expect.stringContaining('Try asking') });
    const long = 'First sentence is short. Second sentence adds more detail for a guided answer.';
    expect(adaptVoiceResponseLength(long, 'SILENT')).toBe('First sentence is short.');
    expect(adaptVoiceResponseLength(long, 'GUIDED')).toBe(long);
    expect(normalizeVoiceTranscript('អង្គរវត្ត')).toBe('អង្គរវត្ត');
    expect(preserveOriginalTranscript('  Angkor Wat!  ')).toBe('Angkor Wat!');
    expect(getVoiceResources('km-KH').typeFallback).toContain('វាយ');
    expect(fromCoreVoiceMode('GUIDE')).toBe('GUIDED');
    expect(toCoreVoiceMode('GUIDED')).toBe('GUIDE');
  });
});
