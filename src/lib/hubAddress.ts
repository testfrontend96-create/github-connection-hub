/** Canonical public mount: https://www.biohackers.world/hub. */
export const HUB_PATH = '/hub'
/** Transitional mount, kept working where it already does; never redirected to or from here. */
export const LEGACY_HUB_PATH = '/biohackinghub'
/** Every prefix the Hub may be served under; the pre-JS document base in vite.config.ts reads this list. */
export const HUB_MOUNTS = [HUB_PATH, LEGACY_HUB_PATH] as const
export const ADMIN_RETURN_KEY = 'hub-admin-return'

/** Hosts where the Hub is reached through the main site's forwarding under HUB_PATH.
 *  The forwarding removes the prefix before the request arrives, so the server
 *  cannot read the mount from the path it is asked for. */
export const MOUNTED_HOSTS = ['www.biohackers.world', 'biohackers.world', 'biohacking-hub.lovable.app']

/** The mount a server render writes into links and file addresses for this host. */
export const mountForHost = (host: string): string =>
  MOUNTED_HOSTS.includes(host.toLowerCase().replace(/:\d+$/, '')) ? HUB_PATH : ''

// Set per request on the server; one deployment serves one host, so it never differs between visitors.
let serverMount = ''
export const setServerMount = (mount: string) => { serverMount = mount }

const mountOf = (pathname: string): string =>
  HUB_MOUNTS.find((mount) => pathname === mount || pathname.startsWith(`${mount}/`)) || ''
const currentBase = (): string => typeof window === 'undefined' ? serverMount : mountOf(window.location.pathname)

/** The same bundle runs at the Lovable root and behind the main site's proxy.
 *  Only the exact mount or its descendants count: /hub-other stays outside.
 *  Without a path it answers for the page being drawn, on the server as well. */
export function hubBase(pathname?: string): string {
  return pathname === undefined ? currentBase() : mountOf(pathname)
}

/** Router Links add their own basename; use this only for native links/resources.
 *  The query and fragment pass through exactly as written. */
export function hubPath(href: string, pathname?: string): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  if (mountOf(href.split(/[?#]/, 1)[0] ?? '')) return href
  return `${hubBase(pathname)}${href}`
}
