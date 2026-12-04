#!/usr/bin/env python3
"""Build the standalone single-file version of The Hollow Below.

Inlines story.js and engine.js into index.html so the whole book ships
as one HTML file — ideal for uploading to a website (e.g. the CMC Network
"interactive books" section) with no folder structure needed.

With --datauri every BOOK_IMAGES URL is also replaced by an embedded base64
data URI, so the single file needs no network at all — this is what gets
deployed to the Creative Minds Reading Room (public/library/the-hollow-below.html).

Flags:
  --datauri                 Embed all local JPEG artwork into the standalone file.
  --cover-from <file>       Optionally reuse a cover data URI from a catalog file.

Usage: python3 tools/build_singlefile.py out.html --datauri
Scene artwork is stored locally; a missing asset fails the build rather than
publishing a page with broken external image URLs.
"""
import base64
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')
ASSETS = os.path.join(ROOT, 'assets')

# All images are local JPEGs so the deployed page does not depend on a CDN.
DATAURI_ASSETS = {
    'cover': 'cover.jpg',
    'threshold': 'threshold.jpg',
    'corridor': 'corridor.jpg',
    'laboratory': 'laboratory.jpg',
    'deep': 'deep.jpg',
    'control': 'control.jpg',
}


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def image_data_uri(path):
    with open(path, 'rb') as f:
        data = f.read()
    if not data.startswith(b'\xff\xd8\xff'):
        sys.exit('ERROR: expected JPEG image: {}'.format(path))
    return 'data:image/jpeg;base64,' + base64.b64encode(data).decode('ascii')


def cover_uri_from_ts(ts_path):
    """Extract the cover data URI from interactiveBooks.ts. Skips the
    interface declaration (`cover: string;`) and joins the concatenated
    string literals of the actual data entry back together."""
    src = read(ts_path)
    for m in re.finditer(r'cover:', src):
        j = src.find('href:', m.end())
        if j < 0:
            continue
        parts = re.findall(r"'([^']*)'", src[m.end():j])
        if not parts:
            continue
        uri = ''.join(parts)
        if uri.startswith('data:image/'):
            return uri
    return None


def main():
    out = None
    datauri = False
    cover_from = None
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        a = args[i]
        if a == '--datauri':
            datauri = True
        elif a == '--cover-from':
            i += 1
            cover_from = args[i]
        elif out is None:
            out = a
        i += 1
    out = out or os.path.join(ROOT, 'dist', 'the-hollow-below.html')

    html = read(INDEX)

    for js_name in ('story.js', 'engine.js'):
        tag = '<script src="{}"></script>'.format(js_name)
        if tag not in html:
            sys.exit('ERROR: expected tag {} missing from index.html'.format(js_name))
        js = read(os.path.join(ROOT, js_name))
        if '</script>' in js:
            sys.exit('ERROR: {} contains a literal </script> which would break inlining'.format(js_name))
        html = html.replace(tag, '<script>\n' + js + '\n</script>')

    if datauri:
        total = 0
        for key, fname in DATAURI_ASSETS.items():
            if key == 'cover':
                uri = None
                if cover_from and os.path.exists(cover_from):
                    uri = cover_uri_from_ts(cover_from)
                    if uri:
                        print('cover: reused {} KB data URI from {}'.format(len(uri) // 1024, cover_from))
                if not uri:
                    img = os.path.join(ASSETS, fname)
                    if not os.path.exists(img):
                        img = os.path.join(ROOT, '..', '..', 'public', 'library', 'covers', 'the-hollow-below.jpg')
                    if os.path.exists(img):
                        uri = image_data_uri(img)
                if not uri:
                    sys.exit('ERROR: missing cover image; run node scripts/assemble_library_books.mjs')
            else:
                path = os.path.join(ASSETS, fname)
                if not os.path.exists(path):
                    sys.exit('ERROR: --datauri needs {} (missing local scene artwork)'.format(path))
                uri = image_data_uri(path)
            total += len(uri)
            # replace whatever the story currently references (CDN URL or local path)
            html, n = re.subn(
                r"({}:) 'assets/[^']*'".format(key),
                r"\1 '{}'".format(uri),
                html,
            )
            if n != 1:
                sys.exit('ERROR: expected exactly 1 reference for "{}", replaced {}'.format(key, n))
        print('inlined {} images (~{} KB of base64)'.format(len(DATAURI_ASSETS), total // 1024))

    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('built {} ({} bytes)'.format(out, len(html.encode('utf-8'))))


if __name__ == '__main__':
    main()
