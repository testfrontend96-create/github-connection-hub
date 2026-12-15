/** Canonical public mount: https://www.biohackers.world/hub. */
export const HUB_PATH = '/hub'
/** Transitional mount, kept working where it already does; never redirected to or from here. */
export const LEGACY_HUB_PATH = '/biohackinghub'
/** Every prefix the Hub may be served under; the pre-JS document base in vite.config.ts reads this list. */
export const HUB_MOUNTS = [HUB_PATH, LEGACY_HUB_PATH] as const
export const ADMIN_RETURN_KEY = 'hub-admin-return'

const currentPath = () => typeof window === 'undefined' ? '/' : window.location.pathname

/** The same bundle runs at the Lovable root and behind the main site's proxy.
 *  Only the exact mount or its descendants count: /hub-other stays outside. */
export function hubBase(pathname = currentPath()): string {
  return HUB_MOUNTS.find((mount) => pathname === mount || pathname.startsWith(`${mount}/`)) || ''
}

/** Router Links add their own basename; use this only for native links/resources.
 *  The query and fragment pass through exactly as written. */
export function hubPath(href: string, pathname = currentPath()): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  if (hubBase(href.split(/[?#]/, 1)[0])) return href
  return `${hubBase(pathname)}${href}`
}
