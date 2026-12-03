import { findCoreSiteMatch, matchCoreFaq } from './coreSiteKnowledge';
import type { DecisionContext } from './coreDecision';

/** Grounded in public catalog or FAQ. Never discloses learner data or changes application state. */
export function coreSpokenReply(query: string, admin: boolean, context?: DecisionContext): string {
  if (matchCoreFaq(query)) return 'I found an answer in the site’s FAQ. You can read it below.';
  const match = findCoreSiteMatch(query, context, admin);
  if (match.content) return `I found ${match.content.title} in the CMC catalog. You can review the result and choose where to go.`;
  if (match.blocked) return 'I found matching material, but I cannot confirm it is available to recommend. Please review the results.';
  if (match.page) return `I found ${match.page.title} in the CMC catalog. You can review the results and choose where to go.`;
  return 'I could not find that in the CMC catalog. Try a subject, skill, or destination.';
}
