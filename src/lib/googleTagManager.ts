import { canTrack, onConsentChange } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { reloadAdvertisingPage } from './advertisingReload'

export const GTM_CONTAINER_ID = 'GTM-NLLPX26L'

/** Uses the existing data layer and consent defaults; never installs a second Google tag. */
export function startGoogleTagManager(container = GTM_CONTAINER_ID) {
  const id = container.trim()
  if (!id || typeof window === 'undefined' || !googleAnalyticsPublicHost(location.hostname) ||
      new URLSearchParams(location.search).has('preview')) return () => {}

  let disposed = false
  let inserted = false
  const load = async () => {
    if (disposed) return
    const allowed = await canTrack('analytics')
    if (disposed) return
    if (!allowed) { if (inserted) reloadAdvertisingPage(); return }
    if (document.getElementById('hub-gtm')) return
    const target = window as unknown as { dataLayer?: unknown[] }
    target.dataLayer ??= []
    target.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })
    const script = document.createElement('script')
    script.id = 'hub-gtm'
    script.async = true
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`
    inserted = true
    document.head.appendChild(script)
  }
  void load()
  const stop = onConsentChange(() => { void load() })
  return () => { disposed = true; stop(); if (inserted) reloadAdvertisingPage() }
}