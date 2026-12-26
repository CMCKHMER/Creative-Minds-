// AI entitlement — who may use the AI features (Nova assistant, writing
// coach, speaking coach).
//
// Policy (owner decision): AI is a **Pro** feature. For now, Pro means the
// site owner only — the `ADMIN_UIDS` account in userProfile.ts. Students,
// teachers and signed-out visitors see a lock notice instead of AI.
//
// When the paid plan launches, grant Pro without touching any UI:
//   · append the subscriber's UID to PRO_AI_UIDS below, or
//   · set `plan: 'pro'` on their Firestore profile and pass it in.
// resolveAiEntitlement already honours both, and every AI surface (Nova,
// coach, speech coach) resolves through this one module.
//
// Honest limit: this gates the UI and the in-browser cores. The direct
// Free.ai/Gemini keys still ship in the page bundle (by design of those
// backends), so a determined visitor could extract a key and call the
// provider directly. The hard wall is the server-side proxy described in
// docs/ai-assistant.md — this module is the entitlement check that proxy
// must mirror when it lands.

import { checkIsAdminUid } from './userProfile';

export type AiTier = 'owner' | 'pro' | 'free';

export interface AiEntitlement {
  allowed: boolean;
  tier: AiTier;
}

/**
 * Paid-Pro account UIDs. Empty for now: only the owner (tier 'owner' via
 * ADMIN_UIDS) has AI access. Add subscriber UIDs here when the pay plan
 * launches — or grant via the profile `plan` field instead (see below).
 */
export const PRO_AI_UIDS: readonly string[] = [];

export interface AiEntitlementInput {
  /** Firebase uid of the signed-in account (session.localId), if any. */
  uid?: string | null;
  /** True when the session already resolved as site admin. */
  isAdmin?: boolean;
  /**
   * Account plan when known ('pro' grants AI). No profile carries this yet;
   * it is accepted now so the pay-plan wiring is a data change, not a
   * refactor.
   */
  plan?: string | null;
}

/** Pure resolver — the one place AI access is decided. */
export function resolveAiEntitlement(input: AiEntitlementInput = {}): AiEntitlement {
  const uid = (input.uid || '').trim();
  if (input.isAdmin || checkIsAdminUid(uid)) {
    return { allowed: true, tier: 'owner' };
  }
  if (
    String(input.plan || '').trim().toLowerCase() === 'pro'
    || (uid !== '' && PRO_AI_UIDS.includes(uid))
  ) {
    return { allowed: true, tier: 'pro' };
  }
  return { allowed: false, tier: 'free' };
}

/** Boolean shortcut for surfaces that only need yes/no. */
export function hasProAiAccess(input: AiEntitlementInput = {}): boolean {
  return resolveAiEntitlement(input).allowed;
}

/** Shared lock copy for AI surfaces (Nova, coach, speech coach). */
export const AI_PRO_ONLY_NOTICE =
  'For now, Pro is limited to the site owner while paid plans are being set up — please check back soon.';
