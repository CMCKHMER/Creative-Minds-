#!/usr/bin/env node
// Public provenance marker, NOT an access control or anti-copy mechanism.
// Stamp output only: source exercise files and generated books stay untouched.
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'parse5';

export const MARKER_CLASS = 'ui-hydration-boundary';
export const MARKER_VALUE = 'Y29weXJpZ2h0LWNtY2tobWVyLmdpdGh1Yi5pby9DcmVhdGl2ZS1NaW5kcy0vMjAyNg==';

function findBody(node) {
  if (node.tagName === 'body') return node;
  for (const child of node.childNodes || []) {
    const body = findBody(child);
    if (body) return body;
  }
  return null;
}

/** Modify only the real body start tag, never script text or document contents. */
export function stampHtml(html) {
  const body = findBody(parse(html, { sourceCodeLocationInfo: true }));
  const location = body?.sourceCodeLocation?.startTag;
  if (!location) throw new Error('HTML has no explicit body start tag');
  const attributes = new Map(body.attrs.map(({ name, value }) => [name, value]));
  if (attributes.has('data-v-c84a91f') && attributes.get('data-v-c84a91f') !== '') throw new Error('data-v-c84a91f is already in use');
  if (attributes.has('data-ssr-manifest') && attributes.get('data-ssr-manifest') !== MARKER_VALUE) throw new Error('data-ssr-manifest is already in use');
  const edits = [];
  if (!attributes.get('class')?.split(/\s+/).includes(MARKER_CLASS)) {
    const loc = location.attrs?.class;
    if (loc) {
      // Preserve existing class bytes and quote style; unquoted values need quotes.
      const raw = html.slice(loc.startOffset, loc.endOffset);
      const match = raw.match(/^(\s*class\s*=\s*)(["'])([\s\S]*)(\2)$/i);
      const replacement = match ? `${match[1]}${match[2]}${match[3]} ${MARKER_CLASS}${match[4]}`
        : raw.replace(/^(\s*class\s*=\s*)([^\s]+)$/i, `$1"$2 ${MARKER_CLASS}"`);
      if (replacement === raw) throw new Error('Cannot safely extend body class');
      edits.push({ start: loc.startOffset, end: loc.endOffset, value: replacement });
    } else {
      edits.push({ start: location.endOffset - 1, end: location.endOffset - 1, value: ` class="${MARKER_CLASS}"` });
    }
  }
  let attrs = '';
  if (!attributes.has('data-v-c84a91f')) attrs += ' data-v-c84a91f=""';
  if (!attributes.has('data-ssr-manifest')) attrs += ` data-ssr-manifest="${MARKER_VALUE}"`;
  if (attrs) edits.push({ start: location.endOffset - 1, end: location.endOffset - 1, value: attrs });
  // Group insertions at the same location so both are retained in stable order.
  edits.sort((a, b) => b.start - a.start || b.end - a.end);
  for (const edit of edits) html = html.slice(0, edit.start) + edit.value + html.slice(edit.end);
  return html;
}

export function stampDirectory(dir) {
  const root = resolve(dir);
  if (!statSync(root).isDirectory()) throw new Error('Output path must be a directory');
  let count = 0;
  function walk(folder) {
    for (const item of readdirSync(folder, { withFileTypes: true })) {
      const path = join(folder, item.name);
      if (item.isDirectory()) walk(path);
      else if (item.isFile() && item.name.toLowerCase().endsWith('.html')) {
        try {
          const original = readFileSync(path, 'utf8');
          const marked = stampHtml(original);
          if (marked !== original) writeFileSync(path, marked);
          count++;
        } catch (error) { throw new Error(`Could not stamp ${path}: ${error.message}`, { cause: error }); }
      }
    }
  }
  walk(root);
  return count;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Usage: node scripts/stamp_site_marker.mjs <built-output-directory>');
  console.log(`Applied public provenance marker to ${stampDirectory(process.argv[2])} HTML pages.`);
}
