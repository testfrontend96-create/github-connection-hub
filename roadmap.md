# Median daily visitors
- [x] Add daily distinct visitor medians with period/source/section filtering and no unrecorded days; SQL regression checks pass.
- [x] Order the six statistics as requested and verify calculations and desktop/phone display; 241 tests pass and independent review is clean.

# Anonymous Visitors statistic
- [x] Add anonymous browser deduplication, protected aggregate counts and Visitors in Stats.
- [x] Verify period/source/section counts, opt-outs, 240 tests and actual recording plus desktop/phone Analytics; synthetic visitor records removed and independent review clean.

# Homepage link Opens
- [x] Add homepage destination counts to Hub activity, preserving permission, bot exclusions and separate page views; article, podcast and Biohacker browser checks passed with recording intercepted, and 223 tests pass.

# Admin navigation and mobile Analytics
- [x] Keep Traffic Log hour labels on one line without vertical clipping; on phones, show Refresh data as an icon beside the hours selector while desktop retains its text. Signed-in phone/desktop checks and 214 tests pass.
- [x] Shorten Page Performance to “Page Perf” on phones; retain rounded tab corners, square both top corners of every mobile Analytics grey content box, extend the unselected Tracking Scripts bottom line to the right edge, and keep the selected tab seamlessly open to the grey box.
- [x] Fit Live site and the username on one mobile row; widen the Pages area to 361px at a 393px viewport and balance Page/Section so Views is visible; desktop checks and 214 tests pass.
- [x] Keep Inbox, Analytics and History on one mobile row; use a one-line mobile “Median time on page” label, vertically center the chart’s Views label, and widen the Pages title column; 393px browser checks and 214 tests pass.
- [x] Add a Pages Publish date column immediately before Last viewed, use publication dates first and creation dates for entries without one, and remove the duplicate Published line; all 276 rows verified across desktop and phone plus 214 tests pass.
- [x] Put the Pages search on the Pages heading row at every screen size, narrow (200px) and right aligned; signed-in desktop and phone checks passed.
- [x] Refine mobile visible-tab widths, align Analytics panel edges, use a document count icon and separate the chart axis label; signed-in 390px, 440px and desktop layout checks passed.
- [x] Move Team into the account dropdown, hide the Reports tab, and use icons for By section statistics.
- [x] Compact the phone Admin tabs, Analytics controls and source explanations; expand the chart, align Pages search and hide Blog/Podcast paths.
- [x] Verify signed-in desktop and 390px phone layouts, including account navigation, all tab rows, refresh, chart overlap and folded explanations.

# Short-lived public content copy
- [x] Add anonymous-only, location-local published-content caching with the owner's 15-second maximum age; Admin and browser refreshes bypass it.
- [x] Verify expiry, cache failures, Admin bypass and preview reloads; 209 tests pass and the independent review is clean.
- [ ] Measure real location-cache hits and speed improvements — waits on publishing; local preview has no edge cache.

# Page and image freshness
- [x] Compare all three story cards across three fresh preview loads before and after background updates: titles and image addresses stayed identical; no browser errors. Saved lead, Blog and Podcast selections are all Latest.
- [ ] Identify the owner's expected main, second and podcast stories; waits on their titles/pictures or screenshot. Do not replace saved selections or delete pictures before identifying the mismatch.
- [x] Reload published content afresh, remove old browser snapshots, and prevent caching page responses while keeping immutable pictures efficient.
- [x] Verify replaced pictures remove their previous image element; desktop and phone reloads discard stale snapshots and restore the current page and picture. All 198 tests pass; independent review found no high-severity issues.

# Startup weight and picture sizes
- [x] Article pages load only their own article text (was every article's text, 3.2 MB); Admin keeps all bodies in its own file.
- [x] Homepage and card pictures offer smaller versions for small screens; picture hosts are connected early; the background content refresh waits until the page has loaded.
- [ ] Shrink uploaded pictures (the 294 KB homepage lead) on phones: owner approved public picture storage, but the workspace blocks public storage. Waits on enabling public storage in workspace Settings → Data; then make `hub-media` public and set `UPLOADS_PUBLIC` in `src/lib/images.ts`.
- [ ] Offered, not started: stop bundling the full content library into the startup file and repeating all episodes in every page (needs pages to receive only their own content).

# Homepage performance fixes
- [x] Superseded by latest-content reloads: each document now reads published content afresh rather than serving the last server copy.
- [x] Load the homepage lead image immediately at high priority with explicit dimensions; keep Admin styling on the Admin route only.
- [x] Verify desktop/phone hero layout and Admin styling in the browser; all 178 app tests pass and the production build is clean, with Admin CSS referenced only by the Admin route.

# Public Back navigation
- [x] Restore the exact scroll position on every public page for Back/Forward by history entry; fresh navigation starts at the top.
- [x] Verify Knowledge Base, Blog with Load more, and Podcast on desktop and phone; 178 app tests plus three Blog storage tests pass.
- [x] Keep fresh Insights anchor links working while preventing them from overriding a restored Back position; both browser paths pass.

# Podcast Back navigation
- [x] Restore Podcast search/topic choices and exact scroll position when returning from an episode with browser Back; fresh visits still start at the top.
- [x] Verify the named episode on desktop and phone, plus topic restoration; 175 tests pass and the build is clean.

# One-time podcast episode tag scan
- [x] Scan all 115 untagged episodes once: 113 review suggestions saved, 111 with topics and 90 with Insights; no AI failures or permanent scan button.
- [x] Verify suggestions stage in Admin, episode tag selections display, phone layout fits and discard leaves public content unchanged; 172 tests pass.

# Tracking Script containers
- [x] Add Admin-only editable identifiers for Google Analytics, Google Tag Manager, Hyros and Yespo in Tracking Scripts.
- [x] Verify saved values, simulated container saves, provider script URLs and desktop/phone layout; 160 tests pass.

# Traffic Log time zone check
- [x] Compare each logged view's browser time zone with the country its address reports and mark disagreements in the Location column.
- [x] Verify in the signed-in Admin screen: a United States address with a Shanghai time zone reads "United States | Time zone says China", matching pairs show no mark, and searching "Shanghai" or "China" finds them; 131 tests pass.

# Temporary Traffic Log
- [x] Admin-started detailed per-view log (Analytics → Traffic Log) with start/stop, search, details and delete.
- [x] Owner confirmed full IP addresses are saved in the log.
- [ ] Owner: publish, then press Start logging in Analytics → Traffic Log.

# Anonymous bot filtering
- [x] Send future anonymous views and reading time through server-side bot checks, saving aggregate categories only.
- [x] Verify crawler, automation, human-source preservation and anonymous payloads; 108 tests pass, browser reports use the mounted endpoint and real server validation rejects private/identifying input. Browser count delivery was intercepted to leave live totals unchanged; independent review found no high-severity issues.

# Stable Traffic sources explanations
- [x] Reserve stable space for source explanations, anonymous-view notes and the collapsed referring-sites control.
- [x] Check all 10 source filters on desktop and phone: By section retains its exact vertical position; all 86 tests pass.

# Analytics filter scroll
- [x] Keep filter, search and pagination updates in place and preserve content during loading.
- [x] Verify filter scroll position in signed-in desktop and phone Analytics; Traffic Sources and By section retain exact scroll positions, and search stays in its current area.

# Traffic Stats refresh
- [x] Add a top-right refresh button that updates both statistics and Hub activity without reloading or resetting filters.
- [x] Verify refresh, failure recovery and desktop/phone layout; 85 tests pass and signed-in browser checks confirm both datasets update without a document reload.

# Browser opt-outs without automatic popups
- [x] Remove automatic privacy popups worldwide and retain manual Cookie settings.
- [x] Honor Global Privacy Control and Do Not Track for analytics and advertising, including saved acceptance.
- [x] Keep optional tracking off in consent-required and unresolved regions without manual acceptance; allow enabled trackers elsewhere unless opted out.
- [x] Verify regional defaults, browser signals, manual settings and tracker requests: 83 tests and five desktop/phone browser scenarios pass; provider delivery intercepted.

# Tracking Scripts descriptions
- [x] Show the owner-supplied Google Tag Manager, Google Analytics, Hyros and Yespo descriptions in the Analytics Tracking Scripts tab.
- [x] Verify the four descriptions render in the signed-in Admin panel on desktop and phone, and that the visitor privacy panel no longer shows them; 74 tests pass and the build is clean.

# Analytics filtered chart
- [x] Move the Views chart directly below Stats and apply period, source and By section filters.
- [x] Verify hourly and daily chart totals, empty sections and signed-in desktop/phone layout; 73 tests passed and independent review found no issues.

# Analytics filtered totals
- [x] Replace Pages visited with Median page views per day, calculated from daily view totals within the selected filters and excluding days without recorded views; order Stats as Median page views per day, Median time on page, Views, Total time spent. On phones, the first label reads Median views / day.
- [x] Make those boxes use the selected period, traffic source and By section totals; five focused tests and signed-in browser checks passed for All, Blog, and Blog plus Search engines.
- [x] Give the boxes their own "Stats" title with vertical spacing above, below and between rows; signed-in desktop and phone checks passed.

# Latest Instagram refresh
- [x] Import the two missing posts from @biohackers.world.media: December 26 cranberries and December 25 Santa, with original uncropped pictures and exact links.
- [x] Verify pictures and exact post links on the homepage and pictures on Social at desktop and phone widths; browser checks passed.

# Anonymous Hub Traffic Stats
- [x] Restore anonymous page views and reading time in the main totals, charts and page list while keeping optional scripts consent-controlled.
- [x] Verify anonymous payloads, period/source filtering, Admin access and desktop/phone browser display; 41 tests passed and private read grants verified. Public timing submissions were intercepted to avoid altering real counts.

# Tracking Scripts panel
- [x] Move installed-script controls into a separate Tracking Scripts section above Analytics; add always-on Hub Analytics and project-level Lovable Analytics rows.
- [x] Verify row layout, off-state naming, independent installed-script saves and signed-in Admin desktop/phone display; 18 tests pass, with live saves simulated.

# Tracking script controls
- [x] Add Admin-only, immediately saved, website-wide switches for Google Analytics, GTM, Hyros and Yespo.
- [x] Verify independent disabling and consent on public pages, desktop/phone Admin controls, reload persistence and failed saves (intercepted saves); 43 tests pass, Admin-only update policy confirmed and review finding fixed.

# Stricter tracking consent
- [x] Require explicit permission everywhere for optional tracking and Hub engagement measurements.
- [x] Store only daily page totals without identifiers before permission, and show them separately in Hub Analytics.
- [x] Verify unanswered, rejected, accepted and withdrawn choices: 35 tests, US/DE browser checks, signed-in Admin display and real anonymous counter access checks passed; synthetic count removed.
- [x] Keep Lovable’s separate visitor analytics enabled, as the owner chose.

# Yespo installation
- [x] Add the supplied script and initialization behind explicit advertising acceptance.
- [x] Test initialization, single loading, rejection, shared withdrawal reload, privacy signals and preview exclusion alongside Hyros; 21 tests and US/DE browser scenarios pass, provider requests intercepted.
- [ ] Update the external privacy policy to name Yespo and its marketing tracking use — waits on the main-site owner.
- [ ] Publish and confirm receipt in Yespo — waits on publishing and Yespo account access.

# Hyros installation
- [x] Add the supplied script with explicit advertising acceptance, separate cookie controls and withdrawal handling.
- [x] Verify script requests, duplicate prevention, preview protection, privacy signals and withdrawal in US/DE browser scenarios; seven Hyros tests and five GTM regression tests pass, provider delivery intercepted.
- [ ] Update the external WordPress privacy policy to name Hyros and its advertising attribution use — waits on the main-site owner.
- [ ] Publish and confirm visitor receipt in Hyros — waits on publishing and Hyros account access.

# Inbox unread tabs
- [x] Put subscribers first, show per-tab new counts, retain read and unread signups with Read controls.
- [x] Verify count updates, reading and reversal, failed saves, suggestion completion, and phone layout with signed-in browser fixtures; nine tests pass.

# Newsletter signup locations
- [x] Capture top, embedded section and bottom form locations and show them in Inbox.
- [x] Verify successful saves, retry on failure, Preview protection and Inbox display; real saved rows confirmed and test entries removed.

# Default Analytics bot exclusion
- [x] Make All except Bots the default traffic-source filter while retaining All sources and Bots for inspection.
- [x] Verify non-bot totals, source switching, Hub interactions and the signed-in Admin display; 17 tests, 14 SQL checks and five browser checks passed.

# Analytics Bot category
- [x] Rename Unknown (old data) to Unknown without reclassifying unrelated records.
- [x] Add Bots as a separate source and categorize the confirmed 121-view episode crawl.
- [x] Verify source filtering, future automated-view categorization and Admin display; 35 tests, five SQL checks and signed-in 1-day Bots/Unknown checks passed.

# Missing FAQ expansions
- [x] Normalize missing browser automation flags for FAQ/Instagram/social saves; reproduced rejection, verified actual FAQ save and Analytics view, and passed regression tests.

# Combined Hub Analytics
- [x] Combine Hub page metrics and interactions in one paginated table; desktop/phone and All statistics verified.
- [x] Track deliberate FAQ expansions across public accordions with Admin-only counts; 12 tests and all three public accordion paths verified.
- [x] Rename shared footer Blog link to Biohacking Hub and verify.

# Admin page URLs
- [x] Keep the selected Admin page in the URL; verified refresh across all main sections and Insights tabs, Analytics statistics, and browser Back/Forward.

# Hub analytics grouping
- [x] Keep Hub activity out of All so its original views, median time, total time and page table remain immediately visible.
- [x] Group Social and Search pages under Hub; report Instagram and social-platform opens separately from page views.
- [x] Verify tracking eligibility, Admin-only aggregation, filtering and desktop/phone display.

# Social platform ordering
- [x] Add platform move controls and shared public ordering through staged publishing.
- [x] Verify movement, data preservation, discard and desktop/phone controls; ten tests and browser checks passed, including shared public ordering.

# Analytics display and pagination
- [x] Simplify requested text, compact source filters, and paginate all pages and referring sites by 100.
- [x] Verify pagination, filtering, full tracking, and desktop/mobile layout; 17 tests passed, real Analytics returned 145 pages, and 205-entry fixtures verified both paginated lists.

# Analytics Pacific Time
- [x] Group views and active time by Pacific calendar days, format last-view dates consistently, and show a time-zone note.
- [x] Verify midnight and daylight-saving boundaries, existing data, and signed-in Analytics; four date tests, six SQL checks, and real 7/30/90-day desktop/phone checks passed.

# Analytics traffic sources
- [x] Record page-arrival sources on new views and timing records, with old records left Unknown.
- [x] Verify Admin-only source breakdown, page filtering, medians and mobile display.

# Usage statistics and search clearing
- [x] Reset all saved Hub page-view and active-time records without changing content or Instagram opening counts; both tables verified empty.
- [x] Keep Admin view and time icons visible with dashes when no statistics are available; verified in the signed-in Admin Blog list.
- [x] Add a clear X to every full-screen and Admin search field; verified Blog, full-screen, Admin content, featured-content and History searches.

# Latest blog import
- [x] Import December 15’s therapeutic plasma exchange article with its full body, original pictures, FAQs, research links and single Longevity topic; verify Blog, Hub and article pages on desktop and phone.

# Knowledge Base mobile controls
- [x] Use the compact “shown of total” mobile count with a full-width search field.
- [x] Show type names before smaller gray counts, with dark labels on phone and desktop.

# Public Hub address
- [x] Prepare root and /biohackinghub navigation; verify article/episode reloads, phone layout, icons, and authenticated editor previews/return. Production resource delivery still requires the external proxy.
- [x] BHW-1170: resolve the Hub under canonical /hub (transitional /biohackinghub kept, no redirect) and point canonical, og:url and structured data at https://www.biohackers.world/hub; search hold unchanged.
- [x] https://www.biohackers.world/hub is active through the external proxy.

# Live podcast feed
- [x] Remove directory episode tags, move dates beside guests, and show durations at the thumbnail’s bottom left with homepage styling.
- [x] Remove the mitochondrial peptides animated preview; keep the still episode picture and its new-tab YouTube link.
- [x] Always show the YouTube button (channel until the exact video is confirmed) and add the December 7 and November 30 videos.
- [x] Start returning visits instantly from the saved copy and refresh episodes, artwork and links in the background.
- [x] Keep stable WebP proxy variants, prioritize the first six directory images, and replace black thumbnail backgrounds; verified phone/desktop loading, 16:9 frames and unchanged proxy addresses after refresh.
- [x] Correct the supplied Spotify episode link and prevent show-page destinations across episodes; verified the button opens the exact genetics episode.
- [x] Audit all 134 Spotify episodes across 23 public list pages; all 134 RSS titles match confirmed episode URLs, with cached live updates for new entries.
- [x] Audit all 134 episodes against all 181 public YouTube videos; save 124 confirmed links and list ten unconfirmed episodes in the audit review.
- [x] Follow every YouTube catalog page; verify all 134 episode buttons, player destinations, restored tracks and phone links.
- [ ] Confirm ten unresolved YouTube matches — blocked by unavailable video details or missing catalog matches; exact links are needed (see .lovable/reviews/youtube-audit.md).
- [x] Podcast directory: halve header-to-search spacing, put episode count beside search, and align card dates with full season/episode labels; verified desktop and phone.
- [x] Read every episode and its artwork from Simplecast through a cached public feed function.
- [x] Preserve curated episode details and stable URLs, with saved content as an offline fallback.
- [x] Verify the latest feed episode and artwork render on the Podcast page.

# Admin refinements
- [x] Move FAQ into Insights and end Hub with Instagram posts followed by Social Media; verified navigation and existing editing controls on desktop, tablet and phone.
- [x] Vertically center list pictures and standardize list-appropriate sort dropdowns; verified alphabetical ordering across nine lists at desktop, tablet and phone widths.
- [x] Add an Instagram posts list and Admin-only Hub opening counts; verify both homepage post placements, bot exclusion and Admin live-preview exclusion.
- [x] Three permission levels (Admin, Editor, Viewer): only Admins see Team; access to the Admin page is by explicit grant only, with no automatic company-email access.
- [x] Add the social media hero card with an Instagram post picker and staged latest/selected choice shared with the homepage.
- [x] Keep the article editor background visible and stationary, and compact Basics, Cover and summary, and Writer fields; verified independent scrolling, Cancel, and layouts at 390, 768, 1217, 1366 and 1920px.
- [x] Register Admin in the page routes, keep public navigation outside Admin, and verify direct loading with visible feedback; signed-in workspace, reload, nested routes and phone sign-in checked.
- [x] Keep section example popups with loading feedback, a new-tab fallback for blocked embedding, and an explicit notice for absent optional sections; verified all four editors, every section button, desktop and phone.
- [x] Add a new-tab article preview beside Cancel / Apply edits; verified unsaved text opens privately, Subscribe sends nothing and Blog stays unchanged.
- [x] Prefill Start here and edit its problem chips.
- [x] Add searchable hero content selection and return to Homepage.
- [x] Stage website changes with sticky Save / Discard controls.
- [x] Dedicated attributed publication history.
- [x] Verify authenticated save, discard and history flows.
- [x] Let the profile sidebar scroll away before More biohackers; center All profiles and match Update list.
- [x] Split profile chips into separate Topics and evidence-marked Focus containers.

# Homepage refinements
- [ ] Import and verify December 18’s pomegranate and Urolithin A Instagram carousel in both homepage placements on desktop and phone.
- [x] Import and verify December 17’s ergothioneine mushroom Instagram carousel in both homepage placements on desktop and phone.
- [x] Import and verify the December 16 Iceland cod-liver-oil Instagram carousel with its full original artwork in both homepage placements on desktop and phone.
- [x] Import the December 14 cold-water swimming Instagram carousel with its original picture; verify both homepage placements on desktop and phone.
- [x] Verify Instagram hero icon directly beside the picture on desktop/phone and one-line previews across all 135 paired podcast cards.
- [x] Verify hero icon/title adjustments, smaller Hub heading, biological-tests priority and full-width mobile Topic questions.
- [x] Verify adjusted Topic preview title spacing, full-width Hub links and 10% larger interest pills on desktop and phones.
- [x] Import the December 12 snow-shoveling and December 13 breathing-muscle Instagram posts with their original WebP pictures; verify homepage placements on desktop and phone.
- [x] Import the latest December 11 indoor-humidity and winter-wellness Instagram post with its original WebP picture; verify both homepage placements on desktop and phone.
- [x] Align topic names with Admin, remove the Physical Activity alias, and keep equal topic-button padding without stretching either row; verified desktop/phone names, spacing and topic navigation.
- [x] Add Performance, Recovery, Tracking and Hormones topic pages with matching artwork, beginner paths and Knowledge Base entries.
- [x] Import the December 9 sea-buckthorn Instagram post and the missing December 4 Miami longevity post with full WebP artwork; verify desktop and phone.
- [x] Make the white navigation pill 30% thicker without changing its height or matched gaps; verified desktop and phone.
- [x] Import the December 8 hearing-health Instagram post with its original full WebP picture and exact post link; verify the homepage on desktop and phone.
- [x] Manually rechecked @biohackers.world.media on December 7 and added its two new posts (December 7 and December 5) to the saved homepage posts.
- [x] Keep saved Instagram posts instead of automatic refresh; manually checked @biohackers.world.media on December 5 and added its latest visible November 17 post to both homepage areas.
- [x] Add 8px above both toolbars and align the Blog description right beside its heading.
- [x] Reduce both right-column headings' top spacing by 2px and widen the active main-navigation pill; verified desktop and phone.
- [x] Switch Instagram to @biohackers.world.media and its Follow destination; refresh the four latest publicly visible posts with full WebP artwork.
- [x] Right-align the Blog card reading time; verified desktop and phone.
- [x] Podcast card: duration right aligned; Podcast over photo at top left matching Start here/New; Season and Episode stacked beside title; verified desktop and phone.
- [x] Show the full first Instagram slide aligned left and a full-height portion of slide two in the remaining square; verified desktop and phone using hosted WebP images (local asset serving returns HTML).
- [x] Scale the Instagram picture inside its square without further cropping; verified desktop and phone.
- [x] Recover the original full Instagram artwork from the rendered post and replace the cropped preview; full image and text fit in the square on desktop and phone.
- [x] Shrink Blog/Podcast pictures and fit a square Instagram post beside them; verified desktop, tablet and phone layouts.
- [x] Replace the September Instagram tile with the supplied post https://www.instagram.com/p/Dfr3KnxCMRz/ and its square WebP picture; verified desktop/phone and exact post link.
- [x] Give the Top terms "Knowledge base" link the topic outline CTA, lowercase "base".
- [x] Halve the gap between the hero and Latest articles.
- [x] Pull All Topics tight against the topic sections below it.
- [x] Give every section outline CTA one uniform border colour, no darker bottom edge.
- [x] Add more breathing room between Top terms and All Topics.
- [ ] Backlog: replace the evidence indicator (data kept in entries, hidden on site and admin)
- [ ] Backlog: Events admin panel — hidden from the admin tab bar (data and panel code kept in place), upcoming events stay as they are on the site
- [ ] Backlog: homepage hero — no dropdown in the hero cards; the Choose button opens a picker with Blog article / Podcast episode tabs

# Detail page headers
- [x] Match all Topic picture backgrounds and align Knowledge Base previews flush left, filling their boxes vertically; verified desktop and phone.
- [x] Add more separated supplements to Nutrition and replace Metabolic Health and Skincare artwork; verified lightweight WebP on desktop and phone.
- [x] Replace Longevity, Metabolic Health, Nutrition, Skincare and Sleep Topic pictures with distinct editorial artwork; verify desktop and phone.
- [x] Serve all built-in Knowledge Base artwork as optimized WebP and prioritize detail-page pictures; verified all 30 entry pictures and reduced their total size by 66%.
- [x] Replace Topic Start here boxes with Biomarker-style pictures and expose their pictures in Admin; verify public pages and authenticated editing.
- [x] Remove the small blue line above the breadcrumbs (Hub / …) on every detail page.
- [x] Match the detail search field to the homepage glass style, reduce its width by 30%, and verify desktop and phone.

# Blog browsing
- [x] Rank shared Hub and Blog topics and Insights topic entries by topic-page plus assigned article-page views; initialize Hub-owned daily counts from Lovable, automatically record public topic/article views, and verify fresh ranking and filters.
- [x] Add Peptides, Meditation, Fitness, Mitochondria, Genetics, Aesthetics, Supplements and Fasting to shared topics, Blog chips and Admin choices; verify filters and topic pages without reassigning existing articles.
- [x] Add a search clear button and selected Search Results chip; topic clicks leave search, verified on desktop/phone with history restoration.
- [x] Load more adds 15 articles; browser Back restores loaded articles, filters and exact scroll position, verified on desktop and phone.

# Blog tagging
- [x] Rank article tags by resolved article relevance, reduce heading tags by 10%, and display only the fitting first row; verified desktop, tablet and phone links.
- [x] Review all 179 articles and reset their Hub topics, Blog categories and Knowledge Base mentions from their content.
- [x] Review all 179 Blog article bodies for relevant new Knowledge Base mentions; added 342 across 121 articles, preserved text/topics/existing tags, updated the saved wellness article, and verified five public links; 242 tests pass.

# Latest Blog import
- [x] Import the December 11 Longevity Diet article with its full body, author, highlights, FAQs and six original WebP pictures; verify Blog and the article on desktop and phone.
- [x] Import the December 8 menopause article with its full body, highlights, FAQs, author and seven WebP images; verify the Blog listing and article page.

# Search visibility
- [x] Give every public page its own title, description, canonical address, share picture and structured data; add robots.txt and a 384-page sitemap; verified on 16 page types.
- [x] Hold every page out of search engines (noindex on all pages, no sitemap) until the hub address is live.
- [x] Hub is live at https://www.biohackers.world/hub: search listing opened, robots tag removed, sitemap regenerated and named in robots.txt.
- [x] The `X-Robots-Tag: noindex, nofollow` header is gone from live Hub pages (checked Dec 26).
- [ ] Add `Sitemap: https://www.biohackers.world/hub/sitemap.xml` to the main site's robots.txt and submit it in Google Search Console — waits on the main-site owner.

# Retire Blog categories
- [x] Blog filters use the Hub topics; remove the category field from the article editor and the category values from all articles; verify Blog and Admin.

# Popular How To guides
- [x] Compare US search demand and add ten distinct guides with practical steps, reliable sources, topic tags and related pictures; verified all ten expansions, search, related links, phone layout, signed-in Admin and unchanged noindex protection.

# Low-search entry review
- [x] Remove the seven reviewed entries at 1,000 monthly searches or below, clean their links, and verify public and signed-in Admin lists; 113 tests pass.

# Automatic mention scan
- [x] Scan article text in the browser when the mentions section is reached (250-word minimum, re-scan only after a significant length change) and add a Scan with AI button; verified signed in with status text, kept removals and a live AI scan.

# Admin statistics
- [x] Remove the Statistics button and page by request; no statistics upgrade or refresh task remains.

# Reports administration
- [x] Add Reports editing with shared staged publishing and hidden-by-default visibility.
- [x] Verify public pages exclude hidden reports and Admin editing preserves their hidden status; real save, reload, cleanup and desktop/phone checks passed.

# Social hero popularity
- [x] Add Popular to the Social media card and an independently activated Instagram posts list.
- [x] Share opening-based selection with the public Hub, preserving staging and Admin-only counts; ten tests and desktop/phone browser checks passed, including real no-data fallback and mocked ranking; no content changes published.

# Hub Hero background
- [x] Add a staged heading-only background toggle; match Blog's heading boundary on desktop, tablet and phone, preserve readable cards, and cancel reverted toggles. Tests and review pass; nothing published during checks.

# Open Biohackers entries
- [x] Add the per-entry Open option and grey non-clickable cards, preserving saved details.
- [x] Verify staging, reverting, directory search and desktop/phone rendering; four tests and browser checks passed, with no changes published.

# Heading-only presentation refinements
- [x] Add a small gap above the hero cards only in Heading-only mode, with white card outlines.
- [x] Use a black enabled Heading-only switch; desktop, tablet and phone checks passed, with no settings published.

# Heading-only white hero boxes
- [x] Replace dark hero box surfaces and lead photo fade with white only in Heading-only mode, maintaining readable text.
- [x] Verify default and enabled modes on desktop, tablet and phone; white backgrounds, fade, text and preserved heading height checked.

# Interests rename
- [x] Rename public and Admin labels and links; preserve existing content and stats.
- [x] Move detail pages to /interests/:slug, redirect old addresses, and update canonical URLs and sitemap.
- [x] Verify public links, redirects, Admin editing, Analytics and tests.

# SEO specialist fixes
- [x] Sitemap and robots.txt Sitemap line list www.biohackers.world/hub addresses; sitemap regenerated (468 pages), tests pass.
- [x] 301 redirect list for all 181 blog posts saved to Files (hub-blog-301-redirects.csv); every old address checked live. Applying it happens on the main site (WordPress/Cloudflare).
- [x] Add GTM-NLLPX26L; consent gating and single loading verified.
- [x] Hyros: supplied script added and permission behavior verified; publishing, external privacy-policy update and provider receipt remain above.
- [x] Yespo script and initialization added and permission behavior verified; publishing, external privacy-policy update and provider receipt remain above.
- [x] noindex header on /hub: no longer sent (checked live Dec 26).
- [x] Server-rendered pages (TanStack Start upgrade): every page type sends its own title, description, canonical and content in the first response; old /faq, /howto and /problems addresses redirect permanently; verified at the root and under a simulated /hub forwarding.
- [ ] Publish the upgrade, then check www.biohackers.world/hub pages and files load through the main site's forwarding — waits on the owner publishing.
- [ ] Optional: move podcast-feed, platform-links and suggest-mentions into the app (record-view stays) — waits on the owner asking.

# Bot classification
- [x] Re-evaluate every saved view: 485 of 773 are Bots, each with a reason and its earlier source; read-only SQL checks pass.
- [x] Upgrade tracking: server-side check for known crawlers, automation and bursts; views linked to reading time and interaction; settled views re-checked when Analytics opens. Rule tests, live function checks and browser checks pass.
- [ ] Takes effect for live visitors once the site is published; until then the old recording continues and is still re-checked.

# Google Analytics page views
- [x] Link Oleg’s connection and add consent-aware page-view tracking without custom events.
- [x] Verify consent controls, real Google page-view requests (delivery intercepted), and preview exclusion; two tests and phone checks pass.
- [ ] Google stream settings: owner must keep Page views and browser-history tracking on and turn off other Enhanced measurement options; this measurement-ID connection cannot change Google settings.

# Lighter startup content
- [x] Pages start from a light copy of the content (723 KB → 365 KB); episode, article and Insights pages load their own full text. Browser checks on desktop and phone pass.
- [x] Built-in Insights bodies and key facts moved out of the startup code (main file 1,107 KB → 913 KB); Admin still edits whole entries.
- [ ] Main homepage picture for phones: waits on public storage being allowed in workspace Settings → Data (still refused Dec 30); then set `UPLOADS_PUBLIC`.
- [ ] Re-measure live speed after the owner publishes.


# Analytics Page Performance
- [x] Add prior mobile/desktop comparisons with percentages.
- [x] Add repeatable browser benchmarks, private saved history and Google PageSpeed link.
- [x] Verify real benchmark saving/reload, failure/retry paths, Admin-only policies and desktop/phone layout; independent review is clean.

# Dated Page Performance results
- [x] Read the new report: LCP 5.3 s, TBT 194 ms, CLS 0; server delay flagged as the largest issue.
- [x] Turn metrics into columns and keep each dated benchmark as a row, with older-results loading.
- [x] Verify repeated dated rows in tests; real browser benchmark, saved reload, failure/retry and desktop/phone layout pass.
- [x] Combine earlier lab tests and browser benchmarks in one table, with LCP percent change against the previous same-device test.

# Shorter wait before the page appears
- [x] One database answer per page instead of six, light copy slimmed in the database (238 KB → 90 KB), no Apple lookup on the server; detail pages read only their own item.
- [x] Trackers (Google Analytics, GTM, Hyros, Yespo) start after the page has loaded; nothing switched off.
- [ ] Re-measure the live page after the owner publishes.
- [ ] Owner's decision: the TikTok, Facebook and Google Ads tags load from inside GTM container GTM-5K9JMLH5, which only the owner can edit in Google Tag Manager.
