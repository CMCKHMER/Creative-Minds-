// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { createVoiceApplicationActionHandler } from '../lib/voiceCore/applicationActionHandler';
import { createVoicePipeline } from '../lib/voiceCore/pipeline';
import { navigateToRegisteredVoicePage } from '../lib/voiceCore/registeredRouteNavigation';
import { resolveRoute } from '../lib/sitePages';
import type { VoiceContext } from '../lib/voiceCore/types';

const baseContext: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: 'command-palette',
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [],
  speechMuted: false, recentIntent: null, recentDestination: null, lastClarification: null,
};

afterEach(() => { window.location.hash = ''; });

describe('registered hash-route voice action integration', () => {
  it('acknowledges only after the existing registered hash route changes in the full pipeline', async () => {
    window.location.hash = '#home';
    const operations = {
      getCurrentRoute: () => resolveRoute(window.location.hash),
      navigateTo: (routeId: string, signal: AbortSignal) => navigateToRegisteredVoicePage(routeId, signal, {
        getCurrentRoute: () => resolveRoute(window.location.hash),
        openPage: (id) => { window.location.hash = id; },
      }),
      isVoicePanelOpen: () => true,
    };
    const handler = createVoiceApplicationActionHandler(operations);
    const pipeline = createVoicePipeline({
      getContext: () => ({ ...baseContext, currentRoute: resolveRoute(window.location.hash) }),
      getMode: () => 'ESSENTIAL', onAction: handler,
    });
    const turn = await pipeline.processFinal({ transcript: 'open pricing', recognitionId: 'hash-route-pricing' });
    expect(resolveRoute(window.location.hash)).toBe('pricing');
    expect(turn).toMatchObject({
      state: 'SUCCESS', response: 'Pricing is open.', shouldSpeak: true,
      acknowledgement: { status: 'SUCCESS', targetId: 'pricing', resultingContext: { currentRoute: 'pricing' } },
    });
    expect(turn?.acknowledgement?.requestId).toBe(turn?.requestId + ':NAVIGATE_PAGE');
    pipeline.completeResponse(turn!.responseId);
    expect(pipeline.getState()).toBe('IDLE');
  });

  it('does not navigate to a route absent from the existing voice page registry', async () => {
    window.location.hash = '#home';
    let openPageCalls = 0;
    const result = await navigateToRegisteredVoicePage('javascript:alert(1)', new AbortController().signal, {
      getCurrentRoute: () => resolveRoute(window.location.hash),
      openPage: () => { openPageCalls++; },
    });
    expect(result).toBe(false);
    expect(openPageCalls).toBe(0);
    expect(window.location.hash).toBe('#home');
  });
});
