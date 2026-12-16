import { describe, expect, it, vi } from 'vitest';
import { createVoiceApplicationActionHandler } from '../lib/voiceCore/applicationActionHandler';
import { resolveVoiceIntent } from '../lib/voiceCore/intentResolver';
import { createNexusVoicePages, VOICE_PAGES } from '../lib/voiceCore/registries';
import { executeVoiceResolution } from '../lib/voiceCore/safeExecutor';
import { parseNexusDestinations, type NexusDestination } from '../lib/voiceCore/nexusBridge';
import type { VoiceActionAcknowledgement, VoiceActionRequest, VoiceContext } from '../lib/voiceCore/types';

const registry: readonly NexusDestination[] = parseNexusDestinations([
  {
    id: 'khmer', name: 'Khmer History Archive', route: 'khmer-history', tag: 'Five eras & 3D heritage explorers',
    description: 'Explore registered Khmer history experiences, including Angkor Wat and the Cambodia 3D map.',
    aliases: ['khmer', 'cambodia', 'history', 'angkor wat'],
    modules: [
      { title: 'Khmer History Hub', route: 'khmer-history' },
      { title: 'Angkor Wat 3D', route: 'angkor-wat-3d' },
      { title: 'Cambodia 3D Map', route: 'cambodia-map-3d' },
    ],
  },
  {
    id: 'tests', name: 'Tests & Practice', route: 'toefl-ibt-mock', tag: 'Assessments and study plans',
    description: 'Explore registered assessments and study plans.', aliases: ['tests', 'assessment', 'toefl'],
    modules: [{ title: 'TOEFL iBT full mock test', route: 'toefl-ibt-mock' }, { title: 'Users & teachers', route: 'users-admin' }],
  },
]);
const pages = [...createNexusVoicePages(registry), ...VOICE_PAGES];
const context: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: 'command-palette',
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [], speechMuted: true,
  recentIntent: null, recentDestination: null, lastClarification: null,
};

function acknowledged(request: VoiceActionRequest, status: VoiceActionAcknowledgement['status'] = 'SUCCESS'): VoiceActionAcknowledgement {
  return { requestId: request.requestId, actionId: request.actionId, status, ok: status === 'SUCCESS' || status === 'NO_CHANGE', safeUserMessage: 'Action complete.', shouldSpeak: true, returnToIdle: true };
}

describe('CMC NEXUS Voice Core bridge', () => {
  it('accepts only safe route identifiers from the live registry and omits the admin destination', () => {
    const parsed = parseNexusDestinations([
      ...registry,
      { id: 'evil', name: 'Evil', route: 'javascript:alert(1)', tag: 'x', description: 'x', aliases: [], modules: [] },
    ]);
    expect(parsed.map(({ id }) => id)).toEqual(['khmer', 'tests']);
    expect(parsed[1].modules.map(({ route }) => route)).not.toContain('users-admin');
    expect(parseNexusDestinations([{ id: 'science', name: 'Science', route: '../outside', tag: 'x', description: 'x' }])).toEqual([]);
  });

  it('turns show and highlight requests into allowlisted globe actions', async () => {
    for (const [transcript, actionId] of [
      ['show me Khmer History', 'PREVIEW_NEXUS_DESTINATION'],
      ['highlight Khmer History', 'HIGHLIGHT_NEXUS_DESTINATION'],
    ] as const) {
      const resolution = resolveVoiceIntent(transcript, context, pages);
      expect(resolution.intent.actionId, transcript).toBe(actionId);
      expect(resolution.entities.nexusNodeId, transcript).toBe('khmer');
      const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request));
      expect(await executeVoiceResolution(resolution, handler, 'safe-node-action', new AbortController().signal, pages)).toMatchObject({ ok: true });
      expect(handler.mock.calls[0][0].payload.destinationId).toBe('khmer');
    }
  });

  it('resolves explicit module navigation from the registered globe module route', async () => {
    const resolution = resolveVoiceIntent('Open Angkor Wat 3D', context, pages);
    expect(resolution.intent.actionId).toBe('NAVIGATE_PAGE');
    expect(resolution.entities.pageId).toBe('nexus-module-angkor-wat-3d');
    const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request));
    await executeVoiceResolution(resolution, handler, 'open-angkor', new AbortController().signal, pages);
    expect(handler.mock.calls[0][0].payload).toMatchObject({ pageId: 'nexus-module-angkor-wat-3d', destinationId: 'khmer', route: 'angkor-wat-3d' });
  });

  it('resolves short references to the current live Nexus node id', () => {
    const result = resolveVoiceIntent('take me there', { ...context, recentDestination: 'khmer' }, pages);
    expect(result.intent.actionId).toBe('NAVIGATE_PAGE');
    expect(result.entities.pageId).toBe('nexus-node-khmer');
  });

  it('routes reset and destination-list requests to the supported actions only', () => {
    expect(resolveVoiceIntent('Reset the globe', context, pages).intent.actionId).toBe('RESET_NEXUS_GLOBE');
    expect(resolveVoiceIntent('What can I explore?', context, pages).intent.actionId).toBe('LIST_NEXUS_DESTINATIONS');
    expect(resolveVoiceIntent('Go back to the Nexus', context, pages).intent.actionId).toBe('RESET_NEXUS_GLOBE');
  });

  it('answers local learning questions from current registered globe context', () => {
    const result = resolveVoiceIntent('What can I learn here?', { ...context, currentSphereNode: 'khmer' }, pages);
    expect(result.intent.id).toBe('page-question');
    expect(result.approvedAnswer).toContain('Khmer History Archive: Explore registered Khmer history experiences');
  });

  it('reports unavailable destinations rather than guessing or executing a route', async () => {
    for (const transcript of ['Open Jupiter', 'Show me Science', 'Highlight Atlantis']) {
      const result = resolveVoiceIntent(transcript, context, pages);
      expect(result.intent.category, transcript).toBe('UNKNOWN');
      expect(result.approvedAnswer, transcript).toContain('registered CMC destinations');
      const handler = vi.fn(async (request: VoiceActionRequest) => acknowledged(request));
      expect(await executeVoiceResolution(result, handler, 'unknown-target', new AbortController().signal, pages)).toMatchObject({ status: 'UNAVAILABLE' });
      expect(handler).not.toHaveBeenCalled();
    }
  });

  it('reports root-destination navigation as ready through its existing NEXUS route', async () => {
    const handler = createVoiceApplicationActionHandler({
      getCurrentRoute: () => 'home', navigateTo: async () => true, isVoicePanelOpen: () => false,
      getVoicePage: (id) => pages.find((page) => page.id === id),
    });
    const request: VoiceActionRequest = {
      requestId: 'node-route-1', actionId: 'NAVIGATE_PAGE', payload: { pageId: 'nexus-node-khmer' },
    };
    expect(await handler(request, new AbortController().signal)).toMatchObject({
      status: 'SUCCESS', targetId: 'khmer', safeUserMessage: 'Khmer History Archive is ready in its existing NEXUS route.',
    });
  });

  it('reports module navigation as ready in the existing NEXUS route, not as an open app page', async () => {
    const navigateTo = vi.fn(async () => true);
    const handler = createVoiceApplicationActionHandler({
      getCurrentRoute: () => 'home', navigateTo, isVoicePanelOpen: () => false,
      getVoicePage: (id) => pages.find((page) => page.id === id),
    });
    const request: VoiceActionRequest = {
      requestId: 'module-route-1', actionId: 'NAVIGATE_PAGE',
      payload: { pageId: 'nexus-module-angkor-wat-3d', route: 'angkor-wat-3d' },
    };
    expect(await handler(request, new AbortController().signal)).toMatchObject({
      status: 'SUCCESS', targetId: 'angkor-wat-3d', safeUserMessage: 'Angkor Wat 3D is ready in its existing NEXUS route.',
    });
    expect(navigateTo).toHaveBeenCalledWith('angkor-wat-3d', expect.any(AbortSignal));
  });

  it('returns truthful action acknowledgements from the application boundary', async () => {
    const performNexusAction = vi.fn(async () => true);
    const handler = createVoiceApplicationActionHandler({
      getCurrentRoute: () => 'home', navigateTo: async () => true, isVoicePanelOpen: () => false,
      getNexusDestinations: () => ['Khmer History Archive', 'Tests & Practice'], performNexusAction,
    });
    const list: VoiceActionRequest = { requestId: 'list-1', actionId: 'LIST_NEXUS_DESTINATIONS', payload: {} };
    expect(await handler(list, new AbortController().signal)).toMatchObject({ status: 'SUCCESS', safeUserMessage: expect.stringContaining('Khmer History Archive') });
    const reset: VoiceActionRequest = { requestId: 'reset-1', actionId: 'RESET_NEXUS_GLOBE', payload: {} };
    expect(await handler(reset, new AbortController().signal)).toMatchObject({ status: 'SUCCESS', safeUserMessage: expect.stringContaining('reset') });
    expect(performNexusAction).toHaveBeenCalledWith({ action: 'reset' }, expect.any(AbortSignal));
  });
});
