/*
 * Interactive books — stories the reader plays instead of just reading.
 *
 * Each entry is rendered as a card on the Reading Room page (LibraryPage.tsx)
 * under the "Interactive books" heading. The game page itself is assembled at
 * deploy time by the workflow (.github/workflows/static.yml) from the source
 * in library-src/<id>/ — tools/build_singlefile.py inlines story.js,
 * engine.js and the art into one self-contained page at
 * public/library/<id>.html, and the cover is assembled from its base64 parts
 * into public/library/covers/<id>.jpg (scripts/assemble_library_books.mjs).
 *
 * A book only flips to status: 'available' once its committed sources build
 * cleanly in CI — the vitest shipped-assets audit then checks the game page
 * and cover on every deploy.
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
