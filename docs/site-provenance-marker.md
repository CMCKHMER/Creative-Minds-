# Public site provenance marker

The HTML marker (`ui-hydration-boundary`, `data-v-c84a91f`, and
`data-ssr-manifest`) is a public attribution fingerprint, **not protection
against copying, proof of ownership, a secret, or a real hydration manifest**.
Anyone can see, copy, change, or remove it. Its encoded value is not encryption.
Do not use the marker to grant access or secure content.

The React entry point has the marker on its existing root element. The
production build also adds the same attributes and class to each output HTML
page's existing body element, without adding wrappers or changing source pages.
This covers standalone pages as well as routed pages. The GitHub Pages workflow
runs the marker once more after announcement preview pages are generated. To
mark any HTML pages produced after the build by another deployment process, run
`node scripts/stamp_site_marker.mjs <output-directory>` as its final step.
The command is idempotent and fails on conflicting attributes or missing body
tags. Static standalone source pages in Vite's development server are not
stamped; the marker is applied to built output.

For real protection, keep private material on a server behind authorization,
enforce access in backend rules, and use copyright notices, monitoring and
appropriate takedown processes for unauthorized copies. Public client-side
code and assets cannot be made uncopyable by an HTML tag.

## Customizing and searching

The current value is Base64 for `copyright-cmckhmer.github.io/Creative-Minds-/2026`,
using the GitHub Pages address already configured in the site. Base64 is just
encoding; it adds no secrecy. To change it, use a browser console to run
`btoa("copyright-yourdomain.com-2026")` (ASCII text), then replace the value in
`index.html`, `scripts/stamp_site_marker.mjs`, and its regression test. Rebuild
and deploy before looking for that value.

You can try an exact search for `data-v-c84a91f` or the full encoded value in
services such as PublicWWW or NerdyData. Coverage, indexing, and exact-match
behavior vary. Matches can include authorized copies and missed sites are not
evidence that no copy exists. Check the pages and their context before making
a copyright claim. A copier can remove or replace the marker.

## Stylesheet fingerprint

The main React stylesheet also includes the inert custom-property value
`ui-spec-774109-v3-cmckhmer-creative-minds-2026` and a hidden pseudo-element
with a `cmckhmer.github.io-Creative-Minds-2026` data-URI fragment. Neither is
a browser workaround, and neither is needed for rendering. The data URI is
inline, not an external tracking URL. This marker is in the main React bundle
used by the routed app; independently served standalone pages do not
necessarily load that stylesheet. Search tools may not index CSS or minified
stylesheets, and can miss or misidentify copies. The CSS can be removed or
changed as easily as the HTML marker.
