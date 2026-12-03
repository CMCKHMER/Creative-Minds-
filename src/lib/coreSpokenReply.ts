import { searchCore } from './coreSearch';

/** Public catalog wording only. Voice never invents answers or changes application state. */
export function coreSpokenReply(query: string, admin: boolean): string {
  const hits = searchCore(query).filter(hit => admin || hit.page.id !== 'users-admin');
  if (!hits.length) return 'I could not find that in the CMC catalog. Try a subject, skill, or destination.';
  const title = hits[0].page.title;
  return `I found ${title} in the CMC catalog. You can review the results and choose where to go.`;
}
