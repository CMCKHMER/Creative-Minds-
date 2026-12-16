export type VoiceState = 'IDLE' | 'LISTENING' | 'PROCESSING' | 'CLARIFYING' | 'ACTING' | 'RESPONDING' | 'SPEAKING' | 'SUCCESS' | 'NO_MATCH' | 'ERROR';
export type VoiceConfidence = 'HIGH' | 'MEDIUM' | 'LOW';
export type VoiceIntentCategory = 'NAVIGATE' | 'PAGE_QUESTION' | 'SITE_HELP' | 'EXPLORE' | 'ACCESSIBILITY' | 'VOICE_CONTROL' | 'SYSTEM_STATUS' | 'OPEN_PANEL' | 'CLOSE_PANEL' | 'SEARCH_LOCAL_CONTENT' | 'UNKNOWN';
export type VoiceMode = 'ESSENTIAL' | 'GUIDED' | 'SILENT';
export type VoiceLanguage = 'en-US' | 'km-KH';
export type VoiceActionId = 'NAVIGATE_PAGE' | 'NAVIGATE_HOME' | 'GO_BACK' | 'SET_VOICE_MODE' | 'STOP_SPEECH' | 'READ_PAGE_SUMMARY' | 'OPEN_HELP' | 'CLOSE_PANEL' | 'PREVIEW_NEXUS_DESTINATION' | 'HIGHLIGHT_NEXUS_DESTINATION' | 'NAVIGATE_NEXUS_DESTINATION' | 'RESET_NEXUS_GLOBE' | 'LIST_NEXUS_DESTINATIONS';
export type VoiceActionStatus = 'SUCCESS' | 'FAILURE' | 'CLARIFICATION_REQUIRED' | 'UNAVAILABLE' | 'CANCELED' | 'NO_CHANGE';

export interface VoicePage {
  readonly id: string;
  readonly title: string;
  readonly route: string;
  readonly href: string;
  readonly aliases: readonly string[];
  readonly summary: string;
  readonly relatedPages: readonly string[];
  readonly voiceActions: readonly string[];
  readonly category?: string;
  readonly requiresConfirmation?: boolean;
  readonly languageAliases?: readonly string[];
  /** Present only for data mirrored from the live CMC NEXUS iframe registry. */
  readonly nexusNodeId?: string;
  readonly nexusModuleRoute?: string;
}

export interface VoiceContext {
  readonly currentRoute: string;
  readonly currentSection: string | null;
  readonly currentSphereNode: string | null;
  readonly activePanel: string | null;
  readonly selectedStructure: string | null;
  readonly selectedActivity: string | null;
  readonly previousRoute: string | null;
  readonly availableActions: readonly string[];
  readonly speechMuted: boolean;
  readonly recentIntent: string | null;
  readonly recentDestination: string | null;
  readonly lastClarification: string | null;
}

export interface VoiceIntentDefinition {
  readonly id: string;
  readonly category: VoiceIntentCategory;
  readonly examples: readonly string[];
  readonly aliases: readonly string[];
  readonly actionId?: VoiceActionId;
  readonly confidenceThreshold: number;
  readonly requiresConfirmation: boolean;
}

export interface VoiceResolution {
  readonly intent: VoiceIntentDefinition;
  readonly confidence: VoiceConfidence;
  readonly score: number;
  readonly normalizedTranscript: string;
  readonly entities: Readonly<Record<string, string>>;
  readonly candidates: readonly VoicePage[];
  readonly requiresConfirmation: boolean;
  readonly approvedAnswer?: string;
}

export interface VoiceActionRequest {
  readonly requestId: string;
  readonly actionId: VoiceActionId;
  readonly payload: Readonly<Record<string, string>>;
}

export interface VoiceActionAcknowledgement {
  readonly requestId: string;
  readonly actionId: VoiceActionId | null;
  readonly status: VoiceActionStatus;
  readonly ok: boolean;
  readonly targetId?: string;
  readonly safeUserMessage: string;
  readonly errorCode?: 'ACTION_TIMEOUT' | 'HANDLER_FAILED' | 'UNREGISTERED_ACTION' | 'UNREGISTERED_DESTINATION' | 'INVALID_PAYLOAD' | 'INTERRUPTED' | 'NO_HANDLER';
  readonly shouldSpeak: boolean;
  readonly returnToIdle: boolean;
  readonly resultingContext?: Readonly<Partial<Pick<VoiceContext, 'currentRoute' | 'activePanel' | 'speechMuted'>>>;
}

export type VoiceExecutionResult = VoiceActionAcknowledgement;

export interface VoiceTurn {
  readonly requestId: string;
  readonly originalTranscript: string;
  readonly normalizedTranscript: string;
  readonly resolution: VoiceResolution;
  readonly response: string;
  readonly shouldSpeak: boolean;
  readonly execution: VoiceExecutionResult | null;
  readonly state: VoiceState;
  readonly responseId: string;
  readonly acknowledgement?: VoiceActionAcknowledgement;
}
