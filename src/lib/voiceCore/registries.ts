import { SITE_PAGES } from '../sitePages';
import type { VoiceActionId, VoiceIntentDefinition, VoicePage } from './types';

/** Registry contains only destinations already represented in the app's page catalog. */
export const VOICE_PAGES: readonly VoicePage[] = Object.freeze(SITE_PAGES.filter((page) => page.id !== 'users-admin').map((page) => Object.freeze({
  id: page.id,
  title: page.title,
  route: page.id,
  href: page.kind === 'section' ? `#${page.id}` : `#${page.id}`,
  aliases: Object.freeze([...(page.aliases ?? []), page.title, page.blurb]),
  summary: page.blurb,
  relatedPages: Object.freeze([]),
  voiceActions: Object.freeze(['NAVIGATE_PAGE', 'READ_PAGE_SUMMARY']),
  category: page.group,
})));

export const VOICE_PAGE_BY_ID: ReadonlyMap<string, VoicePage> = new Map(VOICE_PAGES.map((page) => [page.id, page]));

export const VOICE_INTENTS: readonly VoiceIntentDefinition[] = Object.freeze([
  { id: 'navigate-page', category: 'NAVIGATE', examples: ['open pricing', 'go to the reading room', 'show me games'], aliases: ['open', 'go to', 'take me to', 'navigate to', 'show me'], actionId: 'NAVIGATE_PAGE', confidenceThreshold: 0.68, requiresConfirmation: false },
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
]);

export function getRegisteredVoicePage(id: string): VoicePage | undefined {
  return VOICE_PAGE_BY_ID.get(id);
}
