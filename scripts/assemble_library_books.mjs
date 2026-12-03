// Assembles the library books whose art ships as base64 text parts.
//
// Binary files (a JPEG cover) cannot be committed through the text-only
// content API, so the cover is committed as base64 parts under
// library-src/<id>/src/cover.jpg.b64.NN. This script concatenates them,
// decodes the bytes, verifies the SHA256 against the constant below, and
// writes:
//   - library-src/<id>/assets/cover.jpg   (the single-file build embeds it)
//   - public/library/covers/<id>.jpg      (the shelf card image)
//
// It runs in CI (see .github/workflows/static.yml) before the book build;
// a corrupted or truncated part fails the deploy loudly instead of shipping
// a broken cover.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';

const BOOKS = {
  // sha256 + size of the exact cover.jpg bytes the parts must assemble to.
  'the-hollow-below': {
    coverSha256: '3f646f4aab34c51c5ffd231d06f846000bc1b4223e86c4f287033bf245c2c63c',
    coverSize: 59143,
  },
};

for (const [id, meta] of Object.entries(BOOKS)) {
  const srcDir = `library-src/${id}/src`;
  const parts = readdirSync(srcDir)
    .filter((name) => /^cover\.jpg\.b64\.\d+$/.test(name))
    .sort();
  if (parts.length === 0) {
    console.error(`ERROR: no cover parts found in ${srcDir}`);
    process.exit(1);
  }
  const b64 = parts.map((name) => readFileSync(`${srcDir}/${name}`, 'utf8').trim()).join('');
  const jpg = Buffer.from(b64, 'base64');
  const sha = createHash('sha256').update(jpg).digest('hex');
  if (sha !== meta.coverSha256 || jpg.length !== meta.coverSize) {
    console.error(
      `ERROR: cover parts for ${id} assemble to ${jpg.length} bytes (sha ${sha}), ` +
      `expected ${meta.coverSize} bytes (sha ${meta.coverSha256}) — a part is corrupted or missing`,
    );
    process.exit(1);
  }

  mkdirSync(`library-src/${id}/assets`, { recursive: true });
  writeFileSync(`library-src/${id}/assets/cover.jpg`, jpg);
  mkdirSync('public/library/covers', { recursive: true });
  writeFileSync(`public/library/covers/${id}.jpg`, jpg);
  console.log(`assembled ${id} cover: ${jpg.length} bytes, sha256 ok (${parts.length} parts)`);
}
