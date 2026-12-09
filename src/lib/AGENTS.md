# URL handling
- Article previews use tab-only session storage and the public Article renderer; shared preparation defaults keep Preview and Apply edits identical without publishing or indexing drafts.
- Keep mount detection and native URL prefixing in `hubAddress.ts`; router Links retain unprefixed destinations so both root-hosted previews and proxied subpaths work without double prefixes.
- Build with relative asset URLs and set the document base before resources load; deep links must load bundles from the mount root, never the current page directory.

# Episode previews
- Resolve optional animated preview assets by stable episode slug in `episodePreview.ts`, separate from feed artwork, so live title/image refreshes preserve the preview and other episodes retain their covers.
- Preload episode animations independently, but display them only during non-touch pointer hover; restore the cover on leave and respect reduced motion so page loading never triggers playback.

# Search and sharing head data
- Resolve every public page's title, description, canonical address, share image and structured data in `seo.ts` from the visited path, applied once by `components/Seo.tsx`; filtered or search views canonicalise to their directory, so pages never set head tags themselves (article previews excepted).
- Keep the public origin for canonical links, robots.txt and the sitemap in `SITE_ORIGIN`; regenerate `public/sitemap.xml` with `bun scripts/generate-sitemap.ts` so it lists live content, with dates only from each item's own record.
- Gate all search listing on `SEARCH_LISTING_OPEN` (`robotsFor`) plus the static robots tag in `index.html`; while closed, robots.txt names no sitemap and `public/sitemap.xml` is not shipped, so nothing is indexed under a temporary address.
