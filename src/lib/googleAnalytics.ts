import { canTrack, onConsentChange } from './consent'
import { reloadAdvertisingPage } from './advertisingReload'

export function googleAnalyticsPublicHost(host: string) {
  return ['www.biohackers.world', 'biohackers.world', 'biohacking-hub.lovable.app'].includes(host.toLowerCase())
}

export function googleAnalyticsContainer() {
  return import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY'] ?? ''
}

export function googleAnalyticsConfig() {
  return { allow_google_signals: false, allow_ad_personalization_signals: false }
}

let started = false
/** Google sends the initial page view and tracks history navigation itself. */
export function startGoogleAnalytics(container = googleAnalyticsContainer()) {
  const id = container.trim()
  if (!id || !googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview') || started) return () => {}
  started = true
  let loaded = false
  let disposed = false
  const load = async () => {
    const allowed = await canTrack('analytics')
    if (disposed) return
    if (!allowed) { if (loaded) reloadAdvertisingPage(); return }
    if (loaded) return
    loaded = true
    const gtag = (window as unknown as { gtag: (...args: unknown[]) => void }).gtag
    gtag('set', 'developer_id.dZjgwMW', true)
    gtag('js', new Date())
    gtag('config', id, googleAnalyticsConfig())
    const script = document.createElement('script')
    script.async = true
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`
    document.head.appendChild(script)
  }
  void load()
  const unsubscribe = onConsentChange(() => { void load() })
  return () => { disposed = true; unsubscribe(); started = false; if (loaded) reloadAdvertisingPage() }
}
