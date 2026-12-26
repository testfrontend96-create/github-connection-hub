import { canTrack, onConsentChange } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'

export const GTM_CONTAINER_ID = 'GTM-NLLPX26L'

/** Uses the existing data layer and consent defaults; never installs a second Google tag. */
export function startGoogleTagManager() {
  if (typeof window === 'undefined' || !googleAnalyticsPublicHost(location.hostname) ||
      new URLSearchParams(location.search).has('preview')) return () => {}

  let disposed = false
  const load = async () => {
    if (disposed || !await canTrack('analytics') || disposed || document.getElementById('hub-gtm')) return
    const target = window as unknown as { dataLayer?: unknown[] }
    target.dataLayer ??= []
    target.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    const script = document.createElement('script')
    script.id = 'hub-gtm'
    script.async = true
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_CONTAINER_ID}`
    document.head.appendChild(script)
  }
  void load()
  const stop = onConsentChange(() => { void load() })
  return () => { disposed = true; stop() }
}