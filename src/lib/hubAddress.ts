export const HUB_PATH = '/biohackinghub'
export const ADMIN_RETURN_KEY = 'hub-admin-return'

const currentPath = () => typeof window === 'undefined' ? '/' : window.location.pathname

/** The same bundle runs at the Lovable root and behind the main site's proxy. */
export function hubBase(pathname = currentPath()): string {
  return pathname === HUB_PATH || pathname.startsWith(`${HUB_PATH}/`) ? HUB_PATH : ''
}

/** Router Links add their own basename; use this only for native links/resources. */
export function hubPath(href: string, pathname = currentPath()): string {
  if (!href.startsWith('/') || href.startsWith('//')) return href
  if (hubBase(href)) return href
  return `${hubBase(pathname)}${href}`
}