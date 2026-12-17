# SEO review

2 findings are failing. All listed findings below come from current scans.

| Finding | Level | State |
| --- | --- | --- |
| Crawler rules need attention | mid | failing |
| Sitemap needs attention | mid | failing |
| Public pages explain the Hub and its content | mid | passing |
| No supported search-growth action | low | passing |
| Page metadata describes the Hub | low | passing |
| Share previews describe the Hub | low | passing |
| Structured data is in place | low | passing |
| Home page is reachable | low | passing |
| AI assistants can see your site as markdown | low | passing |
| Search engines see your fully-rendered pages | low | passing |
| Page basics are set | low | passing |

## Important before changing anything

Both failures are domain-mismatch warnings: the scanner expects `biohacking-hub.lovable.app`, while the crawler rules and sitemap intentionally use your chosen public address, `https://www.biohackers.world/hub`.

Your saved requirement says that the Hub is live at that address and should be open to search engines there. The current page metadata uses that address too, and the Lovable-hosted page redirects visitors to it.

Applying the scanner's requested fixes would switch the sitemap to the Lovable address rather than your public website. I recommend leaving these settings unchanged unless you want to change the address used for search discovery. These flags alone do not prove a problem with Google indexing, and I have not marked them fixed.
