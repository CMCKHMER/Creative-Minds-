import { useEffect, useRef } from 'react';
import {
  FREEAI_DAILY_LIMIT,
  FREEAI_HANDLE,
  FREEAI_SCRIPT_ID,
  FREEAI_SCRIPT_SRC,
  bumpFreeAiCount,
  freeAiLimitReached,
} from '../lib/freeAiChat';
import { brandFreeAiWidget, ensureFreeAiTheme, removeFreeAiTheme } from '../lib/freeAiTheme';

/**
 * Loads the Free.ai chat widget for signed-in accounts (the caller
 * decides entitlement — every signed-in uid since the 2026-12-31
 * owner decision, previously Pro-only via resolveAiEntitlement in
 * lib/entitlements.ts) and pulls it again on sign-out, on entitlement
 * loss, or once the account has spent today's 5 questions.
 *
 * The widget script is injected dynamically (never statically in
 * index.html) so anonymous visitors don't even get the bubble. No
 * #freeai-chat container is created: embed.js renders its floating
 * bubble launcher when the container is absent.
 *
 * Counting: a MutationObserver watches for the widget's outgoing user
 * messages (.freeai-msg-user rows) and bumps the per-account daily
 * counter in lib/freeAiChat.ts. When the cap is hit, removal is delayed
 * a few seconds so the last reply can land before the panel disappears.
 * This is a soft, browser-side guardrail by owner decision — a hard cap
 * would need a server proxy in front of the Free.ai endpoint.
 *
 * Owner tier (`unlimited`, tier 'owner' from resolveAiEntitlement):
 * the site owner's private version — always injected for the owner
 * account, never counted and never pulled at the cap. Signed-in
 * members get the same themed widget capped at 5/day; signed-out
 * visitors see nothing.
 *
 * Theming: lib/freeAiTheme.ts re-skins the widget's green defaults
 * into the site violet→cyan/navy palette and swaps the bubble's 💬
 * emoji for a sparkles "Ask AI" pill (see brandFreeAiWidget, also
 * driven by the same observer as bubble/panel nodes appear).
 */
export function FreeAiChatGate({
  uid,
  entitled,
  unlimited = false,
}: {
  uid: string | null;
  entitled: boolean;
  unlimited?: boolean;
}) {
  const teardownTimer = useRef<number | null>(null);

  useEffect(() => {
    if (!uid || !entitled || (!unlimited && freeAiLimitReached(uid))) {
      removeFreeAiWidget();
      return;
    }

    ensureFreeAiScript();
    ensureFreeAiTheme();
    brandFreeAiWidget(unlimited);

    const observer = new MutationObserver((mutations) => {
      brandFreeAiWidget(unlimited);
      if (unlimited) return;
      for (const mutation of mutations) {
        for (const node of Array.from(mutation.addedNodes)) {
          if (node instanceof Element && containsUserMessage(node)) {
            const count = bumpFreeAiCount(uid);
            if (count >= FREEAI_DAILY_LIMIT && teardownTimer.current === null) {
              teardownTimer.current = window.setTimeout(() => {
                teardownTimer.current = null;
                removeFreeAiWidget();
              }, 6000);
            }
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (teardownTimer.current !== null) {
        window.clearTimeout(teardownTimer.current);
        teardownTimer.current = null;
      }
      removeFreeAiWidget();
    };
  }, [uid, entitled, unlimited]);

  return null;
}

function containsUserMessage(node: Element): boolean {
  return node.classList.contains('freeai-msg-user') || node.querySelector('.freeai-msg-user') !== null;
}

function ensureFreeAiScript(): void {
  if (document.getElementById(FREEAI_SCRIPT_ID)) return;
  const script = document.createElement('script');
  script.id = FREEAI_SCRIPT_ID;
  script.src = FREEAI_SCRIPT_SRC;
  script.dataset.handle = FREEAI_HANDLE;
  document.body.appendChild(script);
}

function removeFreeAiWidget(): void {
  document.getElementById(FREEAI_SCRIPT_ID)?.remove();
  document.getElementById('freeai-embed-styles')?.remove();
  removeFreeAiTheme();
  document.querySelectorAll('.freeai-embed-bubble, .freeai-embed-panel').forEach((el) => el.remove());
}
