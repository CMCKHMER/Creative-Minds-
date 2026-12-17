import { describe, expect, it } from 'vitest';
import { EDUCATIONAL_WORLDS, getWorldDestination, getWorldDestinations, getWorldPrimaryDestination, getWorldSitePage } from '../lib/educationalWorlds';
import { KHMER_SUBJECT_PAGES } from '../lib/sitePages';
import { VOICE_PAGES } from '../lib/voiceCore/registries';
import { resolveVoiceIntent } from '../lib/voiceCore/intentResolver';
import type { VoiceContext } from '../lib/voiceCore/types';

const voiceContext: VoiceContext = {
  currentRoute: 'home', currentSection: null, currentSphereNode: null, activePanel: 'command-palette',
  selectedStructure: null, selectedActivity: null, previousRoute: null, availableActions: [], speechMuted: true,
  recentIntent: null, recentDestination: null, lastClarification: null,
};

describe('educational worlds organization layer', () => {
  it('uses unique world IDs and resolves every destination to an existing registry entry', () => {
    expect(new Set(EDUCATIONAL_WORLDS.map(({ id }) => id)).size).toBe(EDUCATIONAL_WORLDS.length);
    for (const world of EDUCATIONAL_WORLDS) {
      expect(getWorldPrimaryDestination(world.id), world.id).toBeDefined();
      expect(getWorldDestinations(world).length, world.id).toBe(world.destinationIds.length);
      expect(new Set(world.destinationIds).size, world.id).toBe(world.destinationIds.length);
      for (const id of world.destinationIds) expect(getWorldDestination(id), `${world.id}: ${id}`).toBeDefined();
    }
  });

  it('references canonical SPA IDs and the existing Khmer subject map without duplicating routes', () => {
    for (const world of EDUCATIONAL_WORLDS) {
      for (const id of world.destinationIds) {
        const destination = getWorldDestination(id)!;
        if (destination.kind === 'page') {
          expect(getWorldSitePage(id), id).toBeDefined();
          expect(destination.href).toBe(`#${id}`);
        }
      }
    }
    for (const id of Object.keys(KHMER_SUBJECT_PAGES)) {
      const destination = getWorldDestination(id);
      expect(destination?.href).toBe(KHMER_SUBJECT_PAGES[id].href);
      expect(EDUCATIONAL_WORLDS.find(({ id: worldId }) => worldId === 'khmer-heritage')?.destinationIds).toContain(id);
    }
  });

  it('registers safe Phase 3 voice destinations for each world and existing primary destination', () => {
    for (const world of EDUCATIONAL_WORLDS) {
      const voicePage = VOICE_PAGES.find(({ id }) => id === `world-${world.id}`);
      expect(voicePage?.route).toBe(`world-${world.id}`);
      expect(voicePage?.voiceActions).toContain('NAVIGATE_PAGE');
      expect(voicePage?.relatedPages).toContain(world.primaryDestinationId);
    }
  });

  it('resolves explicit world voice requests to the same registered world route', () => {
    for (const world of EDUCATIONAL_WORLDS) {
      const result = resolveVoiceIntent(`Open the ${world.title} world`, voiceContext);
      expect(result.intent.actionId, world.id).toBe('NAVIGATE_PAGE');
      expect([`world-${world.id}`, world.primaryDestinationId], world.id).toContain(result.entities.pageId);
    }
  });

  it('keeps a verified science collection link and no empty worlds', () => {
    const science = getWorldDestination('science');
    const observatory = getWorldDestination('solar-system-observatory');
    const studio = getWorldDestination('nova3d-studio');
    const virtualLab = getWorldDestination('virtual-science-laboratory');
    expect(science?.href).toContain('subjects/science.html');
    expect(observatory?.href).toContain('subjects/solar-system-observatory.html');
    expect(observatory?.targetBlank).toBe(true);
    expect(studio?.href).toContain('subjects/science.html#studio-3d');
    expect(virtualLab?.href).toContain('subjects/virtual-science-laboratory.html');
    expect(getWorldDestinations(EDUCATIONAL_WORLDS.find(({ id }) => id === 'science-discovery')!)).toContain(virtualLab);
    expect(EDUCATIONAL_WORLDS.every((world) => getWorldDestinations(world).length > 0)).toBe(true);
  });
});
