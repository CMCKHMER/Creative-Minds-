#!/usr/bin/env python3
"""Build the standalone single-file version of The Hollow Below.

Inlines story.js and engine.js into index.html so the whole book ships
as one HTML file — ideal for uploading to a website (e.g. the CMC Network
"interactive books" section) with no folder structure needed.

With --datauri every BOOK_IMAGES URL is also replaced by an embedded base64
data URI, so the single file needs no network at all — this is what gets
deployed to the Creative Minds Reading Room (public/library/the-hollow-below.html).

Flags:
  --datauri                 Embed the scene images as base64 data URIs.
  --fetch-images            Download threshold/corridor into assets/ when they
                            are missing (the two live CDN URLs). The original
                            cover URL is dead, so the cover comes from
                            --cover-from or from a local assets/cover.jpg.
  --cover-from <file>       Extract the cover data URI from the site's
                            src/data/interactiveBooks.ts (handles concatenated
                            string literals) and reuse those exact bytes. When
                            no cover source is available the built file gets
                            cover: '' and the game falls back to its generative
                            title art.

Usage:  python3 tools/build_singlefile.py            # -> dist/the-hollow-below.html
        python3 tools/build_singlefile.py out.html   # custom output path
        python3 tools/build_singlefile.py out.html --datauri --fetch-images --cover-from ../src/data/interactiveBooks.ts
"""
import base64
import io
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INDEX = os.path.join(ROOT, 'index.html')
ASSETS = os.path.join(ROOT, 'assets')

# asset key -> (source file, max width, JPEG quality)
DATAURI_ASSETS = {
    'cover': ('cover.jpg', 864, 82),
    'threshold': ('threshold.png', 1152, 80),
    'corridor': ('corridor.png', 1152, 80),
}

# Live CDN sources for the scene images (the original cover URL 403s).
FETCHABLE_IMAGES = {
    'threshold': ('https://z-cdn-media.chatglm.cn/files/cf187253-584d-4138-af53-93bd13c3e607.png?auth_key=1884360823-6e9e8415098d47d6ada2e011d9238189-0-8629cecd35126b83326162a6fba7d9d3'),
    'corridor': ('https://z-cdn-media.chatglm.cn/files/ce1749cf-2e23-45d2-869b-46c58a9ed923.png?auth_key=1884360823-fa50c1f9a2c54ea1820982dee48af160-0-762ee1ae1dee29aec39e31c6175b4c49'),
}


def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()


def image_data_uri(path, max_w, quality):
    from PIL import Image
    im = Image.open(path).convert('RGB')
    if im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, 'JPEG', quality=quality, optimize=True, progressive=True)
    return 'data:image/jpeg;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def fetch_images():
    """Download the scene PNGs that the CDN still serves, if not present."""
    os.makedirs(ASSETS, exist_ok=True)
    for key, url in FETCHABLE_IMAGES.items():
        fname = DATAURI_ASSETS[key][0]
        path = os.path.join(ASSETS, fname)
        if os.path.exists(path):
            continue
        print('fetching {} -> {}'.format(key, path))
        urllib.request.urlretrieve(url, path)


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
    fetch = False
    cover_from = None
    args = sys.argv[1:]
    i = 0
    while i < len(args):
        a = args[i]
        if a == '--datauri':
            datauri = True
        elif a == '--fetch-images':
            fetch = True
        elif a == '--cover-from':
            i += 1
            cover_from = args[i]
        elif out is None:
            out = a
        i += 1
    out = out or os.path.join(ROOT, 'dist', 'the-hollow-below.html')

    if fetch:
        fetch_images()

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
        for key, (fname, max_w, quality) in DATAURI_ASSETS.items():
            if key == 'cover':
                uri = None
                if cover_from and os.path.exists(cover_from):
                    uri = cover_uri_from_ts(cover_from)
                    if uri:
                        print('cover: reused {} KB data URI from {}'.format(len(uri) // 1024, cover_from))
                if not uri:
                    img = os.path.join(ASSETS, fname)
                    if os.path.exists(img):
                        uri = image_data_uri(img, max_w, quality)
                if not uri:
                    # No cover source: empty string lets the game fall back to
                    # its generative title art (img.onerror -> artEngine).
                    uri = ''
            else:
                path = os.path.join(ASSETS, fname)
                if not os.path.exists(path):
                    sys.exit('ERROR: --datauri needs {} (missing; run with --fetch-images?)'.format(path))
                uri = image_data_uri(path, max_w, quality)
            total += len(uri)
            # replace whatever the story currently references (CDN URL or local path)
            html, n = re.subn(
                r"({}:) '(?:https://z-cdn-media[^']*|assets/[^']*)'".format(key),
                r"\1 '{}'".format(uri),
                html,
            )
            if n != 1:
                sys.exit('ERROR: expected exactly 1 reference for "{}", replaced {}'.format(key, n))
        print('inlined {} images (~{} KB of base64)'.format(len(DATAURI_ASSETS), total // 1024))

    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8') as f:
        f.write(html)
    print('built {} ({} bytes)'.format(out, len(html.encode('utf-8'))))


if __name__ == '__main__':
    main()
