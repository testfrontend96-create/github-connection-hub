# Biohacking Hub — React

A faithful React + Vite + TypeScript port of the Biohackers World Biohacking Hub.
Content lives in `src/data/*.json`; the design system is the original `src/hub.css`,
reused verbatim. The knowledge-graph resolution (symmetric edges, inbound blog/
podcast references, topic & problem rollups) is ported to `src/lib/data.ts`.

## Run
```bash
npm install
npm run dev      # http://localhost:5190
npm run build    # outputs dist/
npm run preview  # serve the production build
```

## Structure
- `src/lib/data.ts` — data + knowledge graph (ported from build.py)
- `src/components/` — TopNav, Footer, PageHead, Player (site-wide podcast dock),
  shared cards/icons, platform logos
- `src/pages/` — Home, Topic, KnowledgeBase, Entity, Blog, Article, Podcast,
  Episode, Biohackers, Profile, Social, FAQ, Problem, Reports/How-To/About/Search
- `src/hub.css` — the original stylesheet, unchanged

## Deploy
Publish through Lovable. Lovable hosting provides the SPA fallback automatically.

### Intended public address
The Hub's canonical public address is `https://www.biohackers.world/hub`, with
the existing main website remaining at every other path. The same bundle also
works at the root of the Lovable preview/published host.
`/biohackinghub` is a transitional mount: the app still resolves under it where
it is forwarded, but it is not canonical and the app adds no redirect to or
from it.

External proxy configuration is still required; preparing the app does not
activate the address. The website operator must:
- Forward only `/hub` and `/hub/*` (never siblings such as `/hub-other`) to the
  published Lovable origin, removing the `/hub` prefix upstream and preserving
  queries.
- Rewrite the entry HTML's resource `src`/`href`/preload attributes to explicit
  `/hub` paths, and include all nested static resources (`assets`, favicons and
  `__l5e` paths), passing through response content types/statuses without
  caching private admin responses.
- Keep every other main-site path on its existing origin.
- Preserve the Hub path when handling upstream same-origin redirects, and verify
  public deep links, media, and authenticated admin sign-in on the final address.

Canonical links, `og:url` and structured data point at
`https://www.biohackers.world/hub/...`; search listing is open
(`SEARCH_LISTING_OPEN`), and `public/sitemap.xml` is served at `/hub/sitemap.xml`.
The proxy must not add an `X-Robots-Tag: noindex` header to Hub pages, and the
main site's `robots.txt` should name `https://www.biohackers.world/hub/sitemap.xml`.

Relative build resources use an early document base, while router/native links
use a shared mount helper. Admin OAuth returns to the public Hub root and restores
the editor after the session is hydrated. No Cloudflare resources were created
or changed in this project.
