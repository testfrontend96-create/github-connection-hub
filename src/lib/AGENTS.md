# URL handling
- Keep mount detection and native URL prefixing in `hubAddress.ts`; router Links retain unprefixed destinations so both root-hosted previews and proxied subpaths work without double prefixes.
- Build with relative asset URLs and set the document base before resources load; deep links must load bundles from the mount root, never the current page directory.