import type { CoreDecision } from './coreDecision';

/** Bridge live memory changes to presentation. No state, permissions or private data cross the bridge. */
export function subscribeDecisionRefresh(store: { subscribe: (listener: () => void) => () => void }, refresh: () => void) {
  let active = true;
  let pending = false;
  const unsubscribe = store.subscribe(() => {
    if (pending) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      if (active) refresh();
    });
  });
  return () => { active = false; unsubscribe(); };
}

/** A selected route alone is a choice, not evidence of a recommendation. */
export function hasRecommendationEvidence(decision: CoreDecision) {
  return decision.action !== null && decision.evidence.some(({ type }) => type !== 'route-selection');
}
