import { FAQS } from '../data/landingData';
import { buildContentIndex, contentStatus, searchContent } from './coreContent';
import { CORE_RECOMMENDATION_SCORE, searchCore } from './coreSearch';
import { decideCore, type DecisionContext } from './coreDecision';

const ignored = new Set(['what', 'when', 'where', 'which', 'does', 'will', 'have', 'this', 'that', 'with', 'from', 'here', 'about', 'tell', 'please', 'could', 'would', 'your', 'there', 'they', 'their', 'can', 'you', 'the', 'and', 'are', 'for', 'how', 'use', 'using']);
const words = (text: string) => [...new Set((text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []).filter(word => word.length > 2 && !ignored.has(word)))];

/** Only strong question matches; never guess from a single generic word. */
export function matchCoreFaq(query: string) {
  const queryWords = words(query);
  if (queryWords.length < 2) return undefined;
  const matches = FAQS.map(faq => {
    const terms = words(faq.question);
    const overlap = queryWords.filter(word => terms.includes(word)).length;
    return { faq, overlap, ratio: overlap / queryWords.length };
  }).filter(match => match.overlap >= 2 && match.ratio >= 0.75)
    .sort((a, b) => b.ratio - a.ratio || b.overlap - a.overlap);
  if (!matches.length || (matches[1] && matches[0].ratio === matches[1].ratio && matches[0].overlap === matches[1].overlap)) return undefined;
  return matches[0].faq;
}

/** Resolve through the existing decision and access checks; does not select or navigate. */
export function findCoreSiteMatch(query: string, context: DecisionContext | undefined, admin: boolean) {
  const pages = searchCore(query).filter(hit => admin || hit.page.id !== 'users-admin');
  if (!context) return { page: pages[0]?.page, content: undefined, blocked: false };
  const items = buildContentIndex(context.catalog);
  const ids = searchContent(items, query);
  const candidates = pages.filter(hit => hit.score === CORE_RECOMMENDATION_SCORE).map(hit => hit.page.id);
  const decision = decideCore(context, { type: 'search', candidates, contentIds: ids });
  const content = decision.content && items.find(item => item.id === decision.content?.id && item.route === decision.content?.route && contentStatus(item, context.catalog, context.access, context.survey) === 'available');
  return { page: pages[0]?.page, content, blocked: ids.length > 0 && !content };
}
