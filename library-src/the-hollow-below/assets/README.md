# The Hollow Below artwork

`threshold.jpg` and `corridor.jpg` are AI-generated illustrations created for
this story. They are committed as the source artwork and embedded in the
standalone book by `tools/build_singlefile.py --datauri` without a CDN.
`cover.jpg` is assembled from the verified source parts by
`node scripts/assemble_library_books.mjs`. After changing story, engine, or
artwork, run that assembly command followed by:

```
python3 library-src/the-hollow-below/tools/build_singlefile.py public/library/the-hollow-below.html --datauri
```

Commit the rebuilt standalone page as well, so local development and deploys
use the same book. Scenes without a dedicated illustration use the existing
generative art engine.
