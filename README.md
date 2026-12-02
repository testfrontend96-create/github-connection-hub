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
The Hub is prepared for `https://www.biohackers.world/biohackinghub` while the
existing main website remains at other paths. The same bundle also works at the
root of the Lovable preview/published host.

External proxy configuration is still required; preparing the app does not
activate the address. The website operator must:
- Forward only `/biohackinghub` and `/biohackinghub/*` to the published Lovable
  origin, removing the `/biohackinghub` prefix upstream and preserving queries.
- Include all nested static resources (`assets`, favicons and `__l5e` paths),
  and pass through response content types/statuses without caching private admin responses.
- Keep every other main-site path on its existing origin; replace the current
  redirect at `/biohackinghub` with the scoped forwarding rule.
- Preserve the Hub path when handling upstream same-origin redirects, and verify
  public deep links, media, and authenticated admin sign-in on the final address.

Relative build resources use an early document base, while router/native links
use a shared mount helper. Admin OAuth returns to the public Hub root and restores
the editor after the session is hydrated. No Cloudflare resources were created
or changed in this project.
