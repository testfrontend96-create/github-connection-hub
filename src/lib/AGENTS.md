# URL handling
- Article previews use tab-only session storage and the public Article renderer; shared preparation defaults keep Preview and Apply edits identical without publishing or indexing drafts.
- Keep mount detection and native URL prefixing in `hubAddress.ts` (`HUB_PATH` canonical, `HUB_MOUNTS` every served prefix); router Links retain unprefixed destinations so both root-hosted previews and proxied subpaths work without double prefixes.
- The server never trusts the path for the mount: `server.ts` strips any leading mount, serves files asked for under it, sets the per-request mount (`setServerMount`, by host via `MOUNTED_HOSTS`) and re-mounts redirects, because the main site's forwarding removes `/hub` before the request arrives.
- The server router runs at the root and `hubRouter`'s `Link` adds the mount to server-written hrefs; the browser router uses a `rewrite` pair (the framework overwrites `basepath` with its build-time value).
- Built file addresses follow the mount at run time: `transformAssets` in `server.ts` for server-written tags and `window.__hubAsset` (`renderBuiltUrl` in `vite.config.ts`, defined first in the page head) for page code, so one build serves previews and `/hub`.

# Episode artwork
- Render episode covers through the shared static Img component without animation preloads or hover swaps, so artwork stays still and retains image optimization.

# Search and sharing head data
- Resolve every public page's title, description, canonical address, share image and structured data in `seo.ts` from the visited path, written into the server response by each route's `head` through `seoHead.ts` (`pageHead`); filtered or search views canonicalise to their directory, so pages never set head tags themselves (article previews excepted).
- Keep the public origin for canonical links in `SITE_ORIGIN` and add the `HUB_PATH` prefix only in `absoluteUrl`; the sitemap (`sitemapUrl`) and the robots.txt Sitemap line use the same canonical `absoluteUrl` addresses, since search engines ignore entries on another host; regenerate `public/sitemap.xml` with `bun scripts/generate-sitemap.ts` so it lists live content, with dates only from each item's own record.
- Gate all search listing on `SEARCH_LISTING_OPEN` (`robotsFor`); it is open, so `public/sitemap.xml` ships and robots.txt names it. Closing it again also needs the static robots tag back in `index.html`, so nothing is indexed under a temporary address.

# Live content
- Background refreshes (`remote.ts`) refill `data.ts` lists in place via `rebuildContent()` and `liveContent.ts` remounts page content, so derive from those lists inside components, never at module level; a new site build loads on the next link (`siteVersion.ts`), since built-in content cannot be swapped without a load.

# Admin sign-in
- Decide the OAuth broker in `oauthBroker.ts`: a top-level Hub under a mount starts OAuth on the Lovable host's absolute broker, everything else keeps the generated `lovable.auth` wrapper; the proxy routes only the mount, so the relative broker 404s there.

# Server-drawn pages
- Pages are drawn on the server first (TanStack Start): one file per address under `src/routes/`, public pages inside the `_public` layout, Admin browser-only (`ssr: false`); import routing helpers from `hubRouter.tsx`, not the router packages, so links, history keys and query updates keep the Hub's behaviour.
- Nothing that runs while a page is drawn may read `window`, `document`, storage or random values; use `useHydrated()` or an effect, and the root loader's seed for random picks, so the server and the browser draw the same page.
- Each document fetches current published content (`loadServerContent`); beforeLoad passes its finished result through request context to the root loader, avoiding a second read without reusing another request's copy. The root hands the browser the light copy (`contentWeight.ts`; Admin gets the full one); unknown detail slugs throw `notFound()` and retired addresses redirect permanently.

# Startup weight
- Load built-in article bodies on demand in the article route's loader (`loadBuiltInDetail`); only Admin reads them all (`src/admin/articleDetailsAll.ts`), so an article page never downloads other articles' text.
- Give `Img` a `sizes` hint wherever a picture's shown width varies by screen, so `sizeVariants` can offer smaller files; signed upload links are never sent to the optimizer, only their unsigned public address (`UPLOADS_PUBLIC`; the `hub-media` storage is public).
- Text only a detail page shows stays out of the content every page starts with: `slimContent` leaves it out, and that page's route loader fetches it (`loadContentDetail`, built-in Insights bodies via `loadBuiltInEntry`) and merges it over the list item, so add new long fields there rather than to the lists. Episode previews must stay longer than the longest list clip.
- Admin never reads the light copy: its route waits for `ensureFullContent` and it registers built-in entry bodies by a named call (`provideWholeEntries`), because the build drops side-effect-only imports; saving from light content would cut item text short.
- Import the on-demand body file lists (`articleDetails.ts`, `entryDetails.ts`) dynamically inside loaders and keep schema libraries out of `*.functions.ts` validators that public pages call, since both otherwise land in every page's startup code.
- Keep the content in use, the page-load copy marker and the tab-return listener on `window` (`remote.ts`, `hubContent.ts`), because the editor preview swaps changed files into the open page and fresh module state would fall back to built-in content.
- Read saved items, story selections, settings and popular lists through the one `hub_page_content` database function (light or full) and fetch a detail page's own item alone (`serverDetail`), because each extra database round trip delays the first byte of every page.
- Start installed trackers only after the page's `load` event and an idle moment (`startInstalledTracking`), so their downloads never compete with the first screen.
- Cache only anonymous light `hub_page_content` answers in the serving location's Cache API, with a strict age bound measured before the read; full Admin and browser reads bypass it, and cache unavailability falls back to a fresh read. Never cache HTML, sessions, errors or pending promises.
