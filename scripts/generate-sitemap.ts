// Rebuilds public/sitemap.xml from the live content (saved edits and the podcast feed included).
// Run: bun scripts/generate-sitemap.ts
import { writeFileSync } from 'node:fs'
import { loadRemote } from '../src/lib/remote'

await loadRemote()
const { sitemapEntries, sitemapXml } = await import('../src/lib/seo')
const entries = sitemapEntries()
writeFileSync(new URL('../public/sitemap.xml', import.meta.url), sitemapXml(entries))
console.log(`sitemap.xml: ${entries.length} pages`)
process.exit(0)
