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
  return optimized(source, maxWidth, false)
}

// Pictures uploaded in Admin are saved as signed links, which
// the optimizer must never receive. Their storage is public, so their
// unsigned public address is resized like any other public picture. Turn this
// off if that storage is ever made private again.
export const UPLOADS_PUBLIC = true
const UPLOAD_PATH = /^\/storage\/v1\/object\/sign\/(hub-media\/.+)$/

/** The unsigned public address of an Admin upload, or null when `source` is not one. */
export function publicUploadUrl(source: string): string | null {
  try {
    const url = new URL(source)
    const path = url.pathname.match(UPLOAD_PATH)?.[1]
    return path ? `${url.origin}/storage/v1/object/public/${path}` : null
  } catch {
    return null
  }
}

const SIZE_STEPS = [320, 480, 640, 960, 1280]

/**
 * Size variants for a picture whose shown width varies by screen (`srcset`),
 * capped at `maxWidth`. Unlike `webpUrl` this also scales pictures that are
 * already WebP. Undefined when the optimizer cannot serve the picture, so the
 * plain address is used as before.
 */
export function sizeVariants(source: string | undefined, maxWidth: number, uploadsPublic = UPLOADS_PUBLIC): string | undefined {
  const from = (uploadsPublic && source && publicUploadUrl(source)) || source
  const widths = [...SIZE_STEPS.filter(w => w < maxWidth), Math.round(maxWidth)]
  const variants = widths.map(w => `${optimized(from, w, true)} ${w}w`)
  return variants.every(v => v.startsWith(OPTIMIZER)) ? variants.join(', ') : undefined
}

function optimized(source: string | undefined, maxWidth: number | undefined, scaleWebp: boolean): string {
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
  if (/\.(?:svg|avif)$/i.test(url.pathname)) return source
  if (/\.webp$/i.test(url.pathname) && !(scaleWebp && maxWidth)) return source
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
