import { VOICE_ACTIONS, getRegisteredVoicePage } from './registries';
import type { VoiceActionId, VoiceExecutionResult, VoiceResolution } from './types';

export type VoiceActionHandler = (actionId: VoiceActionId, payload: Readonly<Record<string, string>>) => boolean | Promise<boolean>;

/** No dynamic routes or raw transcript reach handlers; success requires handler acknowledgement. */
export async function executeVoiceResolution(
  resolution: VoiceResolution,
  handler: VoiceActionHandler,
  options: { confirmed?: boolean } = {},
): Promise<VoiceExecutionResult> {
  const actionId = resolution.intent.actionId;
  if (!actionId || !VOICE_ACTIONS.has(actionId)) return { ok: false, actionId: null, reason: 'not-registered' };
  if (resolution.requiresConfirmation && !options.confirmed) return { ok: false, actionId, reason: 'confirmation-required' };
  const pageId = resolution.entities.pageId;
  if (actionId === 'NAVIGATE_PAGE' && (!pageId || !getRegisteredVoicePage(pageId))) return { ok: false, actionId, reason: 'invalid-route' };
  try {
    const payload: Readonly<Record<string, string>> = actionId === 'NAVIGATE_PAGE' && pageId ? { pageId } : {};
    const ok = await handler(actionId, payload);
    return ok ? { ok: true, actionId, ...(pageId ? { targetId: pageId } : {}) } : { ok: false, actionId, reason: 'handler-failed' };
  } catch {
    return { ok: false, actionId, reason: 'handler-failed' };
  }
}
