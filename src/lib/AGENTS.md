# URL handling
- Article previews use tab-only session storage and the public Article renderer; shared preparation defaults keep Preview and Apply edits identical without publishing or indexing drafts.
- Keep mount detection and native URL prefixing in `hubAddress.ts` (`HUB_PATH` canonical, `HUB_MOUNTS` every served prefix, also read by the pre-JS base script in `vite.config.ts`); router Links retain unprefixed destinations so both root-hosted previews and proxied subpaths work without double prefixes.
- Resolve every rendered picture address through `imageSrc` in `images.ts` (the shared `Img`, inline CSS artwork; the editor via `editorPictureAttrs`), so same-site pictures carry the mount on the first request and saved content stays unprefixed.
- Build with relative asset URLs and set the document base before resources load; deep links must load bundles from the mount root, never the current page directory.

# Episode artwork
- Render episode covers through the shared static Img component without animation preloads or hover swaps, so artwork stays still and retains image optimization.

# Search and sharing head data
- Resolve every public page's title, description, canonical address, share image and structured data in `seo.ts` from the visited path, applied once by `components/Seo.tsx`; filtered or search views canonicalise to their directory, so pages never set head tags themselves (article previews excepted).
- Keep the public origin for canonical links, robots.txt and the sitemap in `SITE_ORIGIN` and add the `HUB_PATH` prefix only in `absoluteUrl`, so page paths stay unprefixed and the prefix appears once; regenerate `public/sitemap.xml` with `bun scripts/generate-sitemap.ts` so it lists live content, with dates only from each item's own record.
- Gate all search listing on `SEARCH_LISTING_OPEN` (`robotsFor`) plus the static robots tag in `index.html`; while closed, robots.txt names no sitemap and `public/sitemap.xml` is not shipped, so nothing is indexed under a temporary address.

# Live content
- Background refreshes (`remote.ts`) refill `data.ts` lists in place via `rebuildContent()` and `liveContent.ts` remounts page content, so derive from those lists inside components, never at module level; a new site build loads on the next link (`siteVersion.ts`), since built-in content cannot be swapped without a load.

# Admin sign-in
- Decide the OAuth broker in `oauthBroker.ts`: a top-level Hub under a mount starts OAuth on the Lovable host's absolute broker, everything else keeps the generated `lovable.auth` wrapper; the proxy routes only the mount, so the relative broker 404s there.
