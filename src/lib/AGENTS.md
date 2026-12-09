# URL handling
- Article previews use tab-only session storage and the public Article renderer; shared preparation defaults keep Preview and Apply edits identical without publishing or indexing drafts.
- Keep mount detection and native URL prefixing in `hubAddress.ts`; router Links retain unprefixed destinations so both root-hosted previews and proxied subpaths work without double prefixes.
- Build with relative asset URLs and set the document base before resources load; deep links must load bundles from the mount root, never the current page directory.

# Episode previews
- Resolve optional animated preview assets by stable episode slug in `episodePreview.ts`, separate from feed artwork, so live title/image refreshes preserve the preview and other episodes retain their covers.
- Preload episode animations independently, but display them only during non-touch pointer hover; restore the cover on leave and respect reduced motion so page loading never triggers playback.