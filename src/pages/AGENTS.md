# Public browsing
- Save every public page's scroll position by router history-entry key in session storage in the shared public layout; restore only history returns so Back/Forward retains the exact position while new navigation starts fresh. Insights anchor links still open their entry, but must not override a restored Back position.

# Blog browsing
- Save Blog filters and visible count by router history-entry key in session storage; the shared public layout restores the scroll position, so Back retains the exact visit while new navigation starts fresh.

# Podcast browsing
- Save Podcast filters by router history-entry key in session storage; the shared public layout restores the scroll position, so Back retains the exact visit while new navigation starts fresh.

# Episode artwork links
- Resolve the episode picture and Listen on buttons from the same platform links per render; pictures open YouTube in a new tab so background link corrections and channel fallbacks remain consistent.

# Knowledge Base previews
- Share KnowledgePicture artwork resolution between directory rows and homepage terms, guides and editorial entries so saved pictures and optimized fallbacks match; directory images remain lazy-loaded, cover-fit and edge-aligned without changing navigation or expansion.

# How To content
- Store guide instructions as an ordered string list with an optional safety note and named source URLs; expose the same fields in Admin and the directory expansion so guides contain actionable content without separate pages.