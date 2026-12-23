#!/usr/bin/env python3
"""Generate the Kid 9 (Reading Future Create 1) worksheet pages.

Builds public/rfc-create1/{word-list,dictation,unscramble,unit-test,review-tests}.html
from the existing Kid 7 (public/rfc1/) and Kid 11 (public/rfc3/) templates —
the exact same self-contained page pattern every other kid card ships with —
swapping in the Create 1 content transcribed from the teacher's
"K9_Reading Future Create 1" Drive pack (Word List, Dictation Sheet + key,
Unscramble Sheet + key, Unit Test + key, Review Test + key).

The transcribed data lives in public/rfc-create1/data/*.json so the sheets can
be corrected without touching the page engines:
  words.json      — WORDS {unit: [{w,p,d,s}]}           (Word List)
  dictation.json  — UNITS {unit: {track,text,ans[]}}    (Dictation, 20 blanks/unit)
  unscramble.json — UNITS {unit: {passage,options,answers}}
  unittest.json   — T [{t,ab,a,bt,b,p,cq}]              (16 unit tests)
  review.json     — TESTS {test: {bank,fills,mcB,p1,mcC,p2,gaps,pD1,pD2,written,unsc}}

Run from the repository root:  python3 scripts/build_kid9_create1.py
stdlib only, no third-party dependencies.
"""
import json
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, 'public')
OUT = os.path.join(PUB, 'rfc-create1')
DATA = os.path.join(OUT, 'data')


def js(x):
    return json.dumps(x, ensure_ascii=False, separators=(',', ':'))


def read(path):
    with open(path, encoding='utf-8') as f:
        return f.read()


def write(path, s):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        f.write(s)
    print('  wrote', os.path.relpath(path, ROOT), f'({len(s):,} bytes)')


def swap_span(html, start, end, replacement):
    """Replace [start, end) with replacement; the end marker stays (it closes
    the new data object too)."""
    i = html.index(start)
    j = html.index(end, i)
    return html[:i] + replacement + html[j:]


def fmt_obj(pairs):
    return ',\n'.join('  ' + f'{js(k)}:{js(v)}' for k, v in pairs)


def main():
    # ── 1. Word List (Kid 7 template) ──
    words = json.load(open(os.path.join(DATA, 'words.json'), encoding='utf-8'))
    h = read(os.path.join(PUB, 'rfc1', 'word-list.html'))
    h = swap_span(h, 'const WORDS = {', '\n};',
                  'const WORDS = {\n' + fmt_obj(words.items()))
    h = h.replace('Reading Future Change 1', 'Reading Future Create 1')
    h = h.replace('Change 1', 'Create 1')
    write(os.path.join(OUT, 'word-list.html'), h)

    # ── 2. Dictation (Kid 7 template; 20 blanks per unit) ──
    dic = json.load(open(os.path.join(DATA, 'dictation.json'), encoding='utf-8'))
    h = read(os.path.join(PUB, 'rfc1', 'dictation.html'))
    h = swap_span(h, 'const UNITS={', '\n};',
                  'const UNITS={\n' + fmt_obj(dic.items()))
    h = h.replace("drillSource:{stringValue:'rfc1'}",
                  "drillSource:{stringValue:'rfc-create1'}")
    h = h.replace('Reading Future Change 1', 'Reading Future Create 1')
    h = h.replace('Change 1', 'Create 1')
    h = h.replace('fill all 15 blanks', 'fill all 20 blanks')
    h = h.replace('(rfc1)', '(rfc-create1)')
    write(os.path.join(OUT, 'dictation.html'), h)

    # ── 3. Unscramble (Kid 7 template) ──
    uns = json.load(open(os.path.join(DATA, 'unscramble.json'), encoding='utf-8'))
    h = read(os.path.join(PUB, 'rfc1', 'unscramble.html'))
    h = swap_span(h, 'const UNITS={', '\n};',
                  'const UNITS={\n' + fmt_obj(uns.items()))
    h = h.replace("drillSource:{stringValue:'rfc1'}",
                  "drillSource:{stringValue:'rfc-create1'}")
    h = h.replace('Reading Future Change 1', 'Reading Future Create 1')
    h = h.replace('Change 1', 'Create 1')
    h = h.replace('(rfc1)', '(rfc-create1)')
    write(os.path.join(OUT, 'unscramble.html'), h)

    # ── 4. Unit Test (Kid 7 template) ──
    ut = json.load(open(os.path.join(DATA, 'unittest.json'), encoding='utf-8'))
    h = read(os.path.join(PUB, 'rfc1', 'unit-test.html'))
    h = swap_span(h, 'const T=[', '\n];',
                  'const T=[\n' + ',\n'.join('  ' + js(e) for e in ut))
    h = h.replace("drillSource:{stringValue:'rfc1'}",
                  "drillSource:{stringValue:'rfc-create1'}")
    h = h.replace('Reading Future Change 1', 'Reading Future Create 1')
    h = h.replace('Change 1', 'Create 1')
    h = h.replace('(rfc1)', '(rfc-create1)')
    write(os.path.join(OUT, 'unit-test.html'), h)

    # ── 5. Review Tests 1–4 (Kid 11 rfc3 template) ──
    rv = json.load(open(os.path.join(DATA, 'review.json'), encoding='utf-8'))
    h = read(os.path.join(PUB, 'rfc3', 'review-tests.html'))
    h = swap_span(h, 'const TESTS = {', '\n};',
                  'const TESTS = {\n' + fmt_obj(rv.items()))
    h = h.replace("drillSource:{stringValue:'rfc3'}",
                  "drillSource:{stringValue:'rfc-create1'}")
    h = h.replace('Reading Future Create 3', 'Reading Future Create 1')
    h = h.replace('Create 3A', 'Create 1')
    h = h.replace('Create 3', 'Create 1')
    h = h.replace('(rfc3)', '(rfc-create1)')
    write(os.path.join(OUT, 'review-tests.html'), h)

    # ── integrity: every page must carry its data span and Create 1 branding ──
    checks = [
        ('word-list.html', 'const WORDS = {', 16),
        ('dictation.html', 'const UNITS={', 16),
        ('unscramble.html', 'const UNITS={', 16),
        ('unit-test.html', 'const T=[', 16),
        ('review-tests.html', 'const TESTS = {', 4),
    ]
    ok = True
    for fname, start, want in checks:
        s = read(os.path.join(OUT, fname))
        i = s.index(start)
        span = s[i:s.index('\n};', i) + 3 if '\n};' in s[i:] else len(s)]
        if 'Reading Future Create 1' not in s:
            print(f'  ERROR {fname}: branding missing')
            ok = False
        if fname != 'review-tests.html' and 'Change 1' in s:
            print(f'  ERROR {fname}: leftover "Change 1"')
            ok = False
        entries = span.count('\n  "') + span.count('\n  {')
        if entries < want:
            print(f'  ERROR {fname}: expected >= {want} entries, found {entries}')
            ok = False
    if not ok:
        sys.exit(1)
    print('Kid 9 Reading Future Create 1 pages generated.')


if __name__ == '__main__':
    main()
