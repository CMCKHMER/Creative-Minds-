# Archive Social Sharing

Each of the 17 linked archive routes has route-specific Open Graph and X/Twitter metadata and a 1200×630 JPEG in `public/images/archive-og/`. Social crawlers use these absolute, canonical-image URLs to render colorful page cards when a route link is pasted into platforms that support link previews. Sharing buttons are page-wide; contextual exhibit cards keep their focused share action as well.

The page share menu includes mainstream link-sharing destinations, copy, the browser/device share sheet, and a TikTok action. TikTok is offered through `navigator.share()` when the device exposes it as a share target. Where that API is unavailable, the action copies the route title and URL and tells the visitor to paste it in TikTok. A static website cannot guarantee that TikTok is installed, appears in the operating-system share sheet, or displays an Open Graph card for a plain URL; direct TikTok publishing requires TikTok's own authorized integration.

The thumbnails are social preview artwork, not screenshots of the full archive experiences. They use the English route title (English remains the site default) and route-specific heritage motifs.
