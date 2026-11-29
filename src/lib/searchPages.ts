// Search ranking for the command palette.
//
// The site is 27 pages, so this is not a search engine — it is a scorer good
// enough that typing three letters puts the right page first. Pure, so the
// ranking is testable without a DOM.
//
// Order matters more than weights: an exact title match must beat a title
// prefix, which must beat a word-start inside the blurb. Substring matches
// inside a word rank lowest, because "ing" would otherwise surface
// "Reading room" and "Learning games" above everything the visitor meant.
import type { SitePage } from './sitePages';
import { SITE_PAGES } from './sitePages';

/** Score one page against one query. 0 = no match. */
export function scorePage(page: SitePage, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const title = page.title.toLowerCase();
  const blurb = page.blurb.toLowerCase();
  const id = page.id.toLowerCase();
  const group = page.group.toLowerCase();

  if (title === q) return 1000;
  if (id === q) return 960;
  if (title.startsWith(q)) return 900;
  // A word start in the title: "lounge" → "The Brain Lounge".
  if (new RegExp(`\\b${escapeRe(q)}`).test(title)) return 780;
  if (id.startsWith(q)) return 740;
  if (title.includes(q)) return 620;
  if (new RegExp(`\\b${escapeRe(q)}`).test(blurb)) return 480;
  if (blurb.includes(q)) return 360;
  if (id.includes(q)) return 300;
  if (group.startsWith(q)) return 200;
  return 0;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface SearchHit {
  page: SitePage;
  score: number;
  /** The character range of the match in the title, for highlighting. */
  titleRange?: [number, number];
}

/** Rank every page for a query. Empty query → no hits (the palette shows
 *  recents instead of the whole directory). */
export function searchPages(query: string, pages: readonly SitePage[] = SITE_PAGES, limit = 7): SearchHit[] {
  const q = query.trim();
  if (!q) return [];
  const needle = q.toLowerCase();
  const hits: SearchHit[] = [];
  for (const page of pages) {
    // Multi-word queries: every word must appear somewhere.
    const words = needle.split(/\s+/).filter(Boolean);
    if (!words.every((w) => scorePage(page, w) > 0)) continue;
    const score = words.reduce((sum, w) => sum + scorePage(page, w), 0);
    const at = page.title.toLowerCase().indexOf(needle);
    hits.push({
      page,
      score,
      titleRange: at >= 0 ? [at, at + needle.length] : undefined,
    });
  }
  return hits.sort((a, b) => b.score - a.score || a.page.title.localeCompare(b.page.title)).slice(0, limit);
}
