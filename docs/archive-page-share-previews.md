# Archive Page Share Previews

The 17 archive routes publish a real screenshot of each page’s initial rendered viewport as its share thumbnail. Screenshots are stored as 1200 × 630 JPEGs in `public/images/archive-page-previews/`; each route’s `og:image` and `twitter:image` point to its own screenshot using an absolute HTTPS URL.

Social platforms fetch page metadata; they generally do not run the site’s JavaScript to take a live screenshot. The image files and metadata therefore need to be deployed together. When a page’s initial view changes, replace its screenshot and keep its metadata image URL aligned. A platform may continue showing a cached preview for a while after deployment.

The screenshot represents the initial viewport, not every scroll position or interactive state. It was captured from the local page with its local assets. The page’s share menu includes TikTok through the device share sheet when available and a copy-and-paste fallback otherwise; direct posting to TikTok is not supported.
