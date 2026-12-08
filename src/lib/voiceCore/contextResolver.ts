import type { VoiceContext } from './types';
import { getRegisteredVoicePage } from './registries';

export interface VoiceContextResolution { readonly targetPageId: string | null; readonly usedReference: boolean; }

/** Resolves only short-lived, explicit references against registered pages. */
export function resolveVoiceContext(normalized: string, context: VoiceContext): VoiceContextResolution {
  const referential = /\b(there|that page|that one|it|the first one|the last one)\b/.test(normalized);
  if (!referential) return { targetPageId: null, usedReference: false };
  const remembered = context.recentDestination;
  if (remembered && getRegisteredVoicePage(remembered)) return { targetPageId: remembered, usedReference: true };
  if (normalized.includes('there') && getRegisteredVoicePage(context.currentRoute)) return { targetPageId: context.currentRoute, usedReference: true };
  return { targetPageId: null, usedReference: true };
}
