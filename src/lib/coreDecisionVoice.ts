import type { CoreDecision } from './coreDecision';

// The existing character layer receives only the reason, not the memory or scores.
declare global { interface Window { CMCCoreDialogue?: { explain: (reason: string) => string | undefined } } }
export function explainCoreDecision(decision: CoreDecision): string | undefined {
  return typeof window === 'undefined' ? undefined : window.CMCCoreDialogue?.explain(decision.reason);
}
