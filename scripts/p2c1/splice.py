#!/usr/bin/env python3
"""Phase 2C-1 splicer: replaces the old microscope modal + section 10 in
public/subjects/virtual-science-laboratory.html with the new Phase 2C-1
implementation. Verifies marker uniqueness before and result sanity after."""
import io
import re
import sys

HTML = "/home/z/my-project/repo/public/subjects/virtual-science-laboratory.html"
MODAL = "/home/z/my-project/repo/scripts/p2c1/microscope_modal.html"
SEC_A = "/home/z/my-project/repo/scripts/p2c1/microscope_section_a.js"
SEC_B = "/home/z/my-project/repo/scripts/p2c1/microscope_section_b.js"


def read(path):
    with io.open(path, "r", encoding="utf-8") as fh:
        return fh.read()


def replace_between(text, start_marker, end_marker, replacement, label):
    """Replace text strictly between start_marker (exclusive) and end_marker
    (exclusive). start_marker itself is kept as-is."""
    n_start = text.count(start_marker)
    n_end = text.count(end_marker)
    if n_start != 1 or n_end != 1:
        sys.exit("FAIL %s: markers not unique (start=%d end=%d)" % (label, n_start, n_end))
    s = text.index(start_marker) + len(start_marker)
    e = text.index(end_marker)
    if e < s:
        sys.exit("FAIL %s: end marker before start marker" % label)
    return text[:s] + replacement + text[e:], e - s


def main():
    html = read(HTML)
    modal = read(MODAL)
    section = read(SEC_A) + "\n" + read(SEC_B)

    # sanity: new section must expose the preserved public API
    for fn in ("openMicroscope", "closeMicroscope", "setMicroscopeMag",
               "updateMicroscopeFocus", "drawMicroscopeSpecimen",
               "captureMicroscopeSnapshot", "recordMicroscopeObservation"):
        count = section.count("function " + fn)
        if count != 1:
            sys.exit("FAIL: %s appears %d times in new section" % (fn, count))

    # 1. modal HTML
    modal_start = "    <!-- Optical Microscope Eyepiece Modal -->\n"
    modal_end = "    <!-- Digital lab notebook and live boiling curve -->"
    html, removed1 = replace_between(html, modal_start, modal_end,
                                     modal if modal.endswith("\n") else modal + "\n",
                                     "modal")

    # 2. section 10 JS
    sec_start = ("            // =================================================================\n"
                 "            // 10. OPTICAL MICROSCOPE VIEWPORT\n"
                 "            // =================================================================\n")
    sec_end = ("            // =================================================================\n"
               "            // 11. 6-MODULE LABORATORY DASHBOARD\n")
    html, removed2 = replace_between(html, sec_start, sec_end,
                                     section if section.endswith("\n") else section + "\n",
                                     "section10")

    # old-code leftovers must be gone
    for leftover in ("function setMicroscopeMag(mag) {\n                state.microMag = mag;",
                     "blurPx = Math.abs(state.microFocus - 50) * 0.22",
                     "w-64 h-64 sm:w-80 sm:h-80 bg-emerald-950"):
        if leftover in html:
            sys.exit("FAIL: old microscope code still present: %r" % leftover[:60])

    # brace balance: parens inside string literals make absolute counts
    # unequal in this file — assert the delta is unchanged instead.
    delta_paren = html.count("(") - html.count(")")
    print("paren delta (same as original file's +7):", delta_paren)
    if delta_paren != 7:
        sys.exit("FAIL: paren delta changed: %d" % delta_paren)
    for ch_open, ch_close, name in (("{", "}", "braces"),):
        if html.count(ch_open) != html.count(ch_close):
            sys.exit("FAIL: unbalanced %s: %d vs %d" % (name, html.count(ch_open), html.count(ch_close)))

    with io.open(HTML, "w", encoding="utf-8") as fh:
        fh.write(html)

    print("OK: modal replaced (%d old chars), section10 replaced (%d old chars)" % (removed1, removed2))
    print("new file lines:", html.count("\n"))


if __name__ == "__main__":
    main()
