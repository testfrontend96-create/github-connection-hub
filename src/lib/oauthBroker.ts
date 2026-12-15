import { hubBase } from './hubAddress'

/** The Lovable host that serves the OAuth broker. Behind the main site's proxy only the
 *  Hub mount is routed to the app, so the SDK's relative /~oauth/initiate would 404 there. */
export const HUB_OAUTH_BROKER_URL = 'https://biohacking-hub.lovable.app/~oauth/initiate'

/** True when this window is not framed; a cross-origin parent counts as framed. */
export function isTopLevelWindow(): boolean {
  try {
    return window.top === window.self
  } catch {
    return false
  }
}

const currentPath = () => typeof window === 'undefined' ? '/' : window.location.pathname

/** Absolute broker for a top-level Hub served under a mount (/hub or the transitional one);
 *  null everywhere else, so the standalone host and the embedded preview keep the default flow. */
export function oauthBrokerFor(pathname = currentPath(), topLevel = isTopLevelWindow()): string | null {
  return topLevel && hubBase(pathname) ? HUB_OAUTH_BROKER_URL : null
}
