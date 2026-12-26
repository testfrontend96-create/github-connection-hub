// The Hub's routing entry point. Everything comes from the compatibility layer
// except the pieces the Hub needs to behave as before: links that carry the
// /hub mount in server-drawn pages, a location key per history entry, and the
// kind of navigation (new link or Back/Forward).
import { forwardRef, type ComponentProps, type ReactNode } from 'react'
import { useLinkProps, useLocation as useRouterLocation, type AnyRouter } from '@tanstack/react-router'
import { useLocation as useCompatLocation, type LinkProps } from './router-compat'
import { hubBase } from './hubAddress'

export { Navigate, Outlet, NavLink, useNavigate, useParams, useSearchParams } from './router-compat'
export type { LinkProps, NavLinkProps, NavigateOptions, NavigateFunction } from './router-compat'

function parseTo(to: string): { pathname: string; search?: Record<string, string>; hash?: string } {
  const [beforeHash = '', hashStr] = (to ?? '').split('#')
  const [pathname, searchStr] = beforeHash.split('?')
  return {
    pathname: pathname || '.',
    ...(searchStr ? { search: Object.fromEntries(new URLSearchParams(searchStr)) } : {}),
    ...(hashStr ? { hash: hashStr } : {}),
  }
}

/** In the browser the router adds the mount itself. The server is asked for
 *  unprefixed paths (the forwarding strips the mount), so it adds it here. */
const publicHref = (href: unknown): string | undefined => {
  if (typeof href !== 'string') return undefined
  if (typeof window !== 'undefined' || !href.startsWith('/') || href.startsWith('//')) return href
  return `${hubBase()}${href}`
}

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { to, replace, state, children, 'aria-current': ariaCurrent, ...rest },
  ref,
) {
  const { pathname, search, hash } = parseTo(to)
  const {
    'aria-current': _ariaCurrent,
    'data-status': _dataStatus,
    href,
    ...anchorProps
  } = useLinkProps(
    {
      to: pathname,
      activeProps: {},
      ...(search ? { search } : {}),
      ...(hash ? { hash } : {}),
      ...(replace !== undefined ? { replace } : {}),
      ...(state !== undefined ? { state } : {}),
      ...rest,
    } as never,
    ref as never,
  ) as ComponentProps<'a'> & { 'data-status'?: string }
  const shown = publicHref(href)
  return (
    <a {...anchorProps} {...(shown !== undefined ? { href: shown } : {})} {...(ariaCurrent !== undefined ? { 'aria-current': ariaCurrent } : {})}>
      {children as ReactNode}
    </a>
  )
})

/** As before the upgrade: `key` is unique per history entry, so Back returns to the same key. */
export function useLocation() {
  const location = useCompatLocation()
  const state = useRouterLocation({ select: (l) => l.state as { __TSR_key?: string; key?: string } | undefined })
  // The hash keeps its leading "#", as callers written for the previous router expect.
  const hash = location.hash ? `#${location.hash.replace(/^#/, '')}` : ''
  return { ...location, hash, key: state?.__TSR_key ?? state?.key ?? location.key }
}

export type NavigationType = 'POP' | 'PUSH' | 'REPLACE'
// A page load counts as POP, as it did before the upgrade.
let lastNavigation: NavigationType = 'POP'

/** Records how each page switch happened; call once when the browser's router is created. */
export function trackNavigationType(router: AnyRouter) {
  router.history.subscribe(({ action }) => {
    lastNavigation = action.type === 'PUSH' ? 'PUSH' : action.type === 'REPLACE' ? 'REPLACE' : 'POP'
  })
}

export function useNavigationType(): NavigationType {
  useRouterLocation({ select: (l) => l.href })
  return lastNavigation
}
