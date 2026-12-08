import { describe, expect, it, vi } from 'vitest';
import { createVoicePipeline } from '../lib/voiceCore/pipeline';
import { resolveVoiceIntent } from '../lib/voiceCore/intentResolver';
import { executeVoiceResolution } from '../lib/voiceCore/safeExecutor';
import { composeVoiceResponse } from '../lib/voiceCore/responseComposer';
import { fromCoreVoiceMode, toCoreVoiceMode } from '../lib/voiceCore/modeAdapter';
import { adaptVoiceResponseLength } from '../lib/voiceCore/responseComposer';
import { normalizeVoiceTranscript, preserveOriginalTranscript } from '../lib/voiceCore/normalization';
import { getVoiceResources } from '../lib/voiceCore/languageResources';
import type { VoiceContext } from '../lib/voiceCore/types';

const context: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: null,
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [],
  speechMuted: true, recentIntent: null, recentDestination: null, lastClarification: null,
};

describe('CMC Voice Core pipeline', () => {
  it('keeps interim transcripts display-only and processes one final transcript once', async () => {
    const handler = vi.fn(() => true);
    const pipeline = createVoicePipeline({ getContext: () => context, getMode: () => 'SILENT', onAction: handler });
    expect(pipeline.processInterim('open pricing')).toMatchObject({ displayText: 'open pricing', state: 'IDLE' });
    expect(handler).not.toHaveBeenCalled();
    const turn = await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'rec-1' });
    expect(turn).toMatchObject({ originalTranscript: 'open pricing', normalizedTranscript: 'open pricing', state: 'SUCCESS', execution: { ok: true, targetId: 'pricing' } });
    expect(turn?.response).toMatch(/Pricing is ready below/);
    expect(await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'rec-1' })).toBeNull();
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('routes only catalog destinations and uses approved page descriptions for questions', () => {
    expect(resolveVoiceIntent('take me to the reading room', context)).toMatchObject({ intent: { category: 'NAVIGATE' }, entities: { pageId: 'library' } });
    expect(resolveVoiceIntent('what is in the reading room', context).approvedAnswer).toContain('Reading room:');
    expect(resolveVoiceIntent('run some arbitrary javascript', context).intent.category).toBe('UNKNOWN');
  });

  it('requires action acknowledgement and never executes an unregistered route', async () => {
    const result = resolveVoiceIntent('open pricing', context);
    const handler = vi.fn(() => false);
    expect(await executeVoiceResolution({ ...result, entities: { pageId: 'javascript:alert(1)' } }, handler)).toMatchObject({ ok: false, reason: 'invalid-route' });
    expect(handler).not.toHaveBeenCalled();
    expect(await executeVoiceResolution(result, handler)).toMatchObject({ ok: false, reason: 'handler-failed' });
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
