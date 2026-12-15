import { hubPath } from './hubAddress'

const OPTIMIZER = 'https://images.weserv.nl/'
const PUBLIC_ORIGIN = 'https://biohacking-hub.lovable.app'

/**
 * Serve raster artwork as WebP without changing its crop or proportions.
 * Pass `maxWidth` (in device pixels) where the picture is shown small, so the
 * optimizer scales oversized uploads down (never up) instead of sending them whole.
 * Vector artwork, existing WebP files, local bundles and private signed upload
 * links stay direct. The optimizer only receives public, unsigned image URLs.
 */
export function webpUrl(source?: string, maxWidth?: number): string {
  if (!source || /^(?:data|blob):/i.test(source)) return source || ''
  if (/^https:\/\/images\.weserv\.nl\//i.test(source)) return source

  let url: URL
  try {
    if (source.startsWith('/__l5e/')) url = new URL(source, PUBLIC_ORIGIN)
    else url = new URL(source)
  } catch {
    return source
  }
  if (!/^https?:$/.test(url.protocol)) return source
  if (url.protocol === 'http:') url.protocol = 'https:'
  if (/\.(?:svg|webp|avif)$/i.test(url.pathname)) return source
  // Never send signed upload credentials to a third-party image service.
  if (url.searchParams.has('token') || [...url.searchParams.keys()].some(k => /signature|credential/i.test(k))) return source

  // Keep this deterministic: no timestamps or per-visit cache busters. The same
  // source and width reuse the proxy's cached variant; a new source URL gets a new one.
  // wsrv expects the source without a scheme; output=webp is explicit so the
  // response is WebP even when the visitor's browser sends broad Accept headers.
  url.protocol = 'https:'
  return `${OPTIMIZER}?url=${encodeURIComponent(url.host + url.pathname + url.search)}&output=webp${maxWidth ? `&w=${Math.round(maxWidth)}&we` : ''}`
}

/** The address a picture is first requested from. Pictures the optimizer leaves
 *  direct (WebP, vector, bundled) are same-site paths, so they take the Hub mount
 *  here rather than after a failed root request; optimizer and other absolute
 *  addresses pass through. Query and fragment stay exactly as written. */
export function imageSrc(source?: string, maxWidth?: number, pathname?: string): string {
  const optimized = webpUrl(source, maxWidth)
  return optimized === (source || '') ? hubPath(optimized, pathname) : optimized
}

/** Editor pictures display from the mount while the saved address stays unprefixed:
 *  `data-src` carries the saved value whenever the displayed one differs. */
export function editorPictureAttrs(saved?: string | null, pathname?: string): Record<string, string> {
  if (!saved) return {}
  const src = hubPath(saved, pathname)
  return src === saved ? { src } : { src, 'data-src': saved }
}
export const editorPictureSaved = (el: { getAttribute(name: string): string | null }) => el.getAttribute('data-src') || el.getAttribute('src')
