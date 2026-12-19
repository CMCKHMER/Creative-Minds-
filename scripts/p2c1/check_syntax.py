#!/usr/bin/env python3
"""Extract inline <script> blocks from the lab HTML and syntax-check each
with node --check (parse only, no execution)."""
import re
import subprocess
import sys

HTML = "/home/z/my-project/repo/public/subjects/virtual-science-laboratory.html"
OUT = "/tmp/p2c1_check"

import os
os.makedirs(OUT, exist_ok=True)

with open(HTML, "r", encoding="utf-8") as fh:
    html = fh.read()

blocks = re.findall(r"<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>", html, re.S)
print("inline script blocks:", len(blocks))
failed = False
for i, code in enumerate(blocks):
    if not code.strip():
        continue
    path = os.path.join(OUT, "block_%02d.js" % i)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(code)
    r = subprocess.run(["node", "--check", path], capture_output=True, text=True)
    size = len(code)
    if r.returncode != 0:
        failed = True
        print("BLOCK %d (%d chars) FAILED:\n%s" % (i, size, r.stderr[:3000]))
    else:
        print("block %d (%d chars) OK" % (i, size))
sys.exit(1 if failed else 0)
