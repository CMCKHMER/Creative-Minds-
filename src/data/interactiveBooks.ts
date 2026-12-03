/*
 * Interactive books — stories the reader plays instead of just reading.
 *
 * Each entry is rendered as a card on the Reading Room page (LibraryPage.tsx)
 * under the "Interactive books" heading. The Hollow Below source is in
 * library-src/; its cover can be reconstructed from verified base64 parts.
 * Its standalone page must be built and verified with all scene assets
 * before its catalog entry can be marked available.
 * Available entries are checked against public/ by the shipped-assets tests.
 */

export interface InteractiveBook {
  /** Stable id — also used as the data-open-interactive-book attribute on buttons. */
  id: string;
  title: string;
  credit: string;
  /** Short cover-blurb shown on the card. */
  about: string;
  /** Cover art path under public/ (same convention as the PDF books). */
  cover: string;
  /** Page-relative URL of the standalone game file under public/. */
  href: string | null;
  /** Only books with committed, verified assets may be launched. */
  status: 'available' | 'coming-soon';
  /** Small highlight badge on the cover ("New", "Hidden ending", ...). */
  badge: string;
  /** Meta chips shown under the credit line. */
  facts: string[];
}

export const INTERACTIVE_BOOKS: InteractiveBook[] = [
  {
    id: 'the-hollow-below',
    title: 'The Hollow Below',
    credit: 'A Creative Minds original · written by Ry Mam',
    about:
      'Three years after your father vanished inside Facility 7, the fence is bent outward and something under the bedrock is still broadcasting the Resonance. Descend the stairwell he never came back up — every choice rewrites the story, and one ending stays hidden until you have read his notes and spared what you found.',
    cover: 'library/covers/the-hollow-below.jpg',
    href: './library/the-hollow-below.html',
    status: 'available',
    badge: 'New',
    facts: ['31 scenes', '52 choices', '6 endings · 1 hidden', 'Saves your place'],
  },
];
