import { KHMER_SUBJECT_PAGES, SITE_PAGES, TEACHER_COMMAND_CENTER_ROUTE } from '../sitePages';
import { EDUCATIONAL_WORLDS } from '../educationalWorlds';
import type { NexusDestination } from './nexusBridge';
import type { VoiceActionId, VoiceIntentDefinition, VoicePage } from './types';

/** Registry contains only destinations already represented in the app or the live Nexus registry. */
const siteVoicePages: readonly VoicePage[] = SITE_PAGES.filter((page) => page.id !== 'users-admin').map((page) => Object.freeze({
  id: page.id,
  title: page.title,
  route: page.id,
  href: `#${page.id}`,
  aliases: Object.freeze([...(page.aliases ?? []), page.title, page.blurb]),
  summary: page.blurb,
  relatedPages: Object.freeze([]),
  voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
  category: page.group,
}));

const subjectVoicePages: readonly VoicePage[] = Object.entries(KHMER_SUBJECT_PAGES).map(([id, page]) => Object.freeze({
  id,
  title: page.title,
  route: id,
  href: page.href,
  aliases: Object.freeze([
    id.replace(/-/g, ' '), page.title,
    ...(id === 'memory-archive' ? ['Khmer Rouge', 'Democratic Kampuchea', '1975 to 1979', 'ECCC', 'Tuol Sleng'] : []),
  ]),
  summary: id === 'memory-archive'
    ? 'Cambodia Memory Archive covering 1975 to 1979, with historical records and remembrance materials.'
    : `${page.title} is an available Khmer History Archive destination.`,
  relatedPages: Object.freeze([]),
  voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
  category: 'khmer-history',
}));

const worldVoicePages: readonly VoicePage[] = EDUCATIONAL_WORLDS.map((world) => Object.freeze({
  id: `world-${world.id}`,
  title: `${world.title} world`,
  route: `world-${world.id}`,
  href: `#world-${world.id}`,
  aliases: Object.freeze([world.title, ...world.aliases, `open ${world.title}`, `explore ${world.title}`]),
  summary: world.summary,
  relatedPages: Object.freeze([...world.destinationIds]),
  voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
  category: 'educational-world',
}));

const teacherCorePage: VoicePage = Object.freeze({
  id: TEACHER_COMMAND_CENTER_ROUTE,
  title: 'Teacher Command Center',
  route: TEACHER_COMMAND_CENTER_ROUTE,
  href: '#teacher-command-center',
  aliases: Object.freeze(['teacher command center', 'classroom command center']),
  summary: 'The CMC Teacher Command Center connects classroom tools, learning data, and teaching workflows.',
  relatedPages: Object.freeze([]),
  voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
  category: 'classroom',
});

export const VOICE_PAGES: readonly VoicePage[] = Object.freeze([
  ...siteVoicePages,
  ...subjectVoicePages,
  ...worldVoicePages,
  teacherCorePage,
]);
export const VOICE_PAGE_BY_ID: ReadonlyMap<string, VoicePage> = new Map(VOICE_PAGES.map((page) => [page.id, page]));

/** Build matching entries from the registry sent by the live holographic globe. */
export function createNexusVoicePages(destinations: readonly NexusDestination[]): readonly VoicePage[] {
  const modules: VoicePage[] = [];
  const nodes: VoicePage[] = [];
  for (const destination of destinations) {
    const moduleAliases = destination.modules.map((module) => module.title);
    nodes.push(Object.freeze({
      id: `nexus-node-${destination.id}`,
      title: destination.name,
      route: destination.route,
      href: `#${destination.route}`,
      aliases: Object.freeze([...destination.aliases, destination.tag, ...moduleAliases]),
      summary: destination.description,
      relatedPages: Object.freeze(destination.modules.map((module) => module.route)),
      voiceActions: Object.freeze(['PREVIEW_NEXUS_DESTINATION', 'HIGHLIGHT_NEXUS_DESTINATION', 'NAVIGATE_NEXUS_DESTINATION']),
      category: 'nexus',
      nexusNodeId: destination.id,
    }));
    for (const module of destination.modules) {
      modules.push(Object.freeze({
        id: `nexus-module-${module.route}`,
        title: module.title,
        route: module.route,
        href: `#${module.route}`,
        aliases: Object.freeze([module.title, module.route.replace(/-/g, ' ')]),
        summary: `${module.title} is available in ${destination.name}.`,
        relatedPages: Object.freeze([]),
        voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
        category: destination.name,
        nexusNodeId: destination.id,
        nexusModuleRoute: module.route,
      }));
    }
  }
  return Object.freeze([...modules, ...nodes]);
}

export const VOICE_INTENTS: readonly VoiceIntentDefinition[] = Object.freeze([
  { id: 'navigate-page', category: 'NAVIGATE', examples: ['open pricing', 'go to the reading room', 'take me to learning games'], aliases: ['open', 'go to', 'take me to', 'navigate to', 'visit'], actionId: 'NAVIGATE_PAGE', confidenceThreshold: 0.68, requiresConfirmation: false },
  { id: 'preview-destination', category: 'EXPLORE', examples: ['show me Khmer History', 'tell me about science', 'where can I learn about Cambodia'], aliases: ['show me', 'show', 'preview', 'tell me about', 'where can i learn about', 'what can i learn about'], actionId: 'PREVIEW_NEXUS_DESTINATION', confidenceThreshold: 0.56, requiresConfirmation: false },
  { id: 'highlight-destination', category: 'EXPLORE', examples: ['highlight science', 'select Khmer History'], aliases: ['highlight', 'point out', 'select destination'], actionId: 'HIGHLIGHT_NEXUS_DESTINATION', confidenceThreshold: 0.72, requiresConfirmation: false },
  { id: 'reset-globe', category: 'NAVIGATE', examples: ['reset the globe', 'go back to the Nexus'], aliases: ['reset the globe', 'reset globe', 'reset view', 'go back to nexus', 'go back to the nexus', 'back to nexus'], actionId: 'RESET_NEXUS_GLOBE', confidenceThreshold: 0.72, requiresConfirmation: false },
  { id: 'list-destinations', category: 'EXPLORE', examples: ['what can I explore', 'show available destinations'], aliases: ['what can i explore', 'what can i visit', 'available destinations', 'show destinations', 'list destinations'], actionId: 'LIST_NEXUS_DESTINATIONS', confidenceThreshold: 0.62, requiresConfirmation: false },
  { id: 'page-question', category: 'PAGE_QUESTION', examples: ['what is in the reading room', 'tell me about pricing'], aliases: ['what is', 'what does', 'tell me about', 'describe'], confidenceThreshold: 0.56, requiresConfirmation: false },
  { id: 'site-help', category: 'SITE_HELP', examples: ['what can I say', 'what can you do', 'help me'], aliases: ['help', 'what can i say', 'what can you do'], actionId: 'OPEN_HELP', confidenceThreshold: 0.6, requiresConfirmation: false },
  { id: 'local-search', category: 'SEARCH_LOCAL_CONTENT', examples: ['find a workbook', 'search for a topic'], aliases: ['find', 'search for', 'look for'], confidenceThreshold: 0.58, requiresConfirmation: false },
  { id: 'go-home', category: 'NAVIGATE', examples: ['go home', 'show the home page'], aliases: ['go home', 'home page'], actionId: 'NAVIGATE_HOME', confidenceThreshold: 0.76, requiresConfirmation: false },
  { id: 'go-back', category: 'NAVIGATE', examples: ['go back', 'previous page'], aliases: ['go back', 'previous page'], actionId: 'GO_BACK', confidenceThreshold: 0.76, requiresConfirmation: false },
  { id: 'explore', category: 'EXPLORE', examples: ['what is new', 'recommend a game', 'explore the archive'], aliases: ['what is new', 'recommend', 'explore', 'suggest'], confidenceThreshold: 0.56, requiresConfirmation: false },
  { id: 'accessibility', category: 'ACCESSIBILITY', examples: ['stop speaking', 'mute voice', 'make text larger'], aliases: ['stop speaking', 'mute voice', 'turn off speech'], actionId: 'STOP_SPEECH', confidenceThreshold: 0.72, requiresConfirmation: false },
  { id: 'voice-control', category: 'VOICE_CONTROL', examples: ['use essential replies', 'turn silent mode on'], aliases: ['essential mode', 'guide mode', 'silent mode', 'mute', 'unmute'], actionId: 'SET_VOICE_MODE', confidenceThreshold: 0.76, requiresConfirmation: false },
  { id: 'open-panel', category: 'OPEN_PANEL', examples: ['open the voice panel', 'open core'], aliases: ['open voice panel', 'open core'], actionId: 'OPEN_HELP', confidenceThreshold: 0.72, requiresConfirmation: false },
  { id: 'close-panel', category: 'CLOSE_PANEL', examples: ['close the voice panel'], aliases: ['close voice panel', 'close core'], actionId: 'CLOSE_PANEL', confidenceThreshold: 0.72, requiresConfirmation: false },
  { id: 'system-status', category: 'SYSTEM_STATUS', examples: ['is speech available', 'check microphone status'], aliases: ['microphone status', 'speech status', 'is speech available'], confidenceThreshold: 0.68, requiresConfirmation: false },
  { id: 'unknown', category: 'UNKNOWN', examples: [], aliases: [], confidenceThreshold: 1, requiresConfirmation: false },
]);

export const VOICE_ACTIONS: ReadonlySet<VoiceActionId> = new Set([
  'NAVIGATE_PAGE', 'NAVIGATE_HOME', 'GO_BACK', 'SET_VOICE_MODE', 'STOP_SPEECH', 'READ_PAGE_SUMMARY', 'OPEN_HELP', 'CLOSE_PANEL',
  'PREVIEW_NEXUS_DESTINATION', 'HIGHLIGHT_NEXUS_DESTINATION', 'NAVIGATE_NEXUS_DESTINATION', 'RESET_NEXUS_GLOBE', 'LIST_NEXUS_DESTINATIONS',
]);

export function getRegisteredVoicePage(id: string, pages: readonly VoicePage[] = VOICE_PAGES): VoicePage | undefined {
  if (pages === VOICE_PAGES) return VOICE_PAGE_BY_ID.get(id);
  return pages.find((page) => page.id === id) ?? VOICE_PAGE_BY_ID.get(id);
}
