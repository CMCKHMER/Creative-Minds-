# The Hollow Below artwork

`threshold.jpg`, `corridor.jpg`, `laboratory.jpg`, `deep.jpg`, and `control.jpg` are AI-generated illustrations created for
this story. They are committed as the source artwork and embedded in the
standalone book by `tools/build_singlefile.py --datauri` without a CDN.
`cover.jpg` is assembled from the verified source parts by
`node scripts/assemble_library_books.mjs`. After changing story, engine, or
artwork, run that assembly command followed by:

```
python3 library-src/the-hollow-below/tools/build_singlefile.py public/library/the-hollow-below.html --datauri
```

Commit the rebuilt standalone page as well, so local development and deploys
use the same book. Scene artwork is reused across related locations. The generative art engine remains
as a fallback while images load or if they fail.
