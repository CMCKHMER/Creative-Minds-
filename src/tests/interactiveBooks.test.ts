import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INTERACTIVE_BOOKS } from '../data/interactiveBooks';

const publicDir = resolve(process.cwd(), 'public');

describe('interactiveBooks catalog', () => {
  it('offers at least one interactive book with unique ids and real hrefs', () => {
    expect(INTERACTIVE_BOOKS.length).toBeGreaterThan(0);
    expect(new Set(INTERACTIVE_BOOKS.map((book) => book.id)).size).toBe(INTERACTIVE_BOOKS.length);
    for (const book of INTERACTIVE_BOOKS) {
      if (book.status === 'available') expect(book.href).toMatch(/^\.\/library\/[a-z0-9-]+\.html$/);
      else expect(book.href).toBeNull();
      expect(book.cover).toMatch(/^library\/covers\/[a-z0-9-]+\.jpg$/);
    }
  });

  it('does not offer The Hollow Below until its complete game is shipped', () => {
    const book = INTERACTIVE_BOOKS.find((entry) => entry.id === 'the-hollow-below');
    expect(book).toBeDefined();
    if (!existsSync(resolve(publicDir, 'library/the-hollow-below.html'))) {
      expect(book!.status).toBe('coming-soon');
      expect(book!.href).toBeNull();
    }
    expect(existsSync(resolve(publicDir, book!.cover))).toBe(true);
    expect(statSync(resolve(publicDir, book!.cover)).size).toBeGreaterThan(20_000);
  });

  it('gives every card complete copy', () => {
    for (const book of INTERACTIVE_BOOKS) {
      expect(book.about.length).toBeGreaterThan(80);
      expect(book.facts.length).toBeGreaterThan(2);
      expect(book.badge).not.toBe('');
      expect(book.credit).not.toBe('');
    }
  });

  describe('shipped assets', () => {
    for (const book of INTERACTIVE_BOOKS) {
      const gameFile = book.href ? resolve(publicDir, book.href.replace('./', '')) : null;
      const coverFile = resolve(publicDir, book.cover);
      // While a new book's assets have not been committed yet, only the
      // catalog is checked; the moment public/library/<id>.html and its
      // cover land, the full audit turns on automatically.
      it.skipIf(book.status !== 'available')(`ships ${book.id} under public/library/ with the title inside`, () => {
        expect(gameFile).not.toBeNull();
        expect(existsSync(gameFile!)).toBe(true);
        const html = readFileSync(gameFile!, 'utf8');
        expect(html).toContain(book.title);
      });

      it.skipIf(book.status !== 'available')(`ships a real cover image for ${book.id}`, () => {
        expect(existsSync(coverFile)).toBe(true);
        expect(statSync(coverFile).size).toBeGreaterThan(20_000);
      });
    }

    it.skipIf(!existsSync(resolve(publicDir, 'library/the-hollow-below.html')))(
      'The Hollow Below build is the full v2 book: images embedded, hidden ending intact',
      () => {
        const html = readFileSync(resolve(publicDir, 'library/the-hollow-below.html'), 'utf8');
        expect(html).toContain("cover: 'data:image/jpeg;base64,");
        expect(html).not.toContain('z-cdn-media');
        // The hidden ending chain (needs read_notes + spared_creature) must ship.
        expect(html).toContain('answer_signal');
        expect(html).toContain('ending_listener');
      },
    );
  });
});
