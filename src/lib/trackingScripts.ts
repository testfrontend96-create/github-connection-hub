import { supabase } from '../integrations/supabase/client'
import { googleAnalyticsPublicHost, startGoogleAnalytics } from './googleAnalytics'
import { startGoogleTagManager } from './googleTagManager'
import { startHyros } from './hyros'
import { startYespo } from './yespo'

export const TRACKING_SCRIPTS = [
  ['google_analytics', 'Google Analytics', 'Page-view reports'],
  ['gtm', 'Google Tag Manager (GTM)', 'Marketing tag container'],
  ['hyros', 'Hyros', 'Advertising attribution'],
  ['yespo', 'Yespo', 'Marketing web tracking'],
] as const
export type TrackingProvider = typeof TRACKING_SCRIPTS[number][0]
export type TrackingScript = { provider: TrackingProvider; enabled: boolean }

export async function readTrackingScripts(): Promise<TrackingScript[]> {
  const { data, error } = await supabase.from('tracking_scripts').select('provider, enabled').order('provider')
  if (error || !data) throw new Error('Tracking settings could not be loaded. Please try again.')
  return data as TrackingScript[]
}

export async function saveTrackingScript({ provider, enabled }: TrackingScript) {
  const { data, error } = await supabase.from('tracking_scripts').update({ enabled }).eq('provider', provider).select('provider, enabled').single()
  if (error || !data) throw new Error('The setting was not saved. Please try again.')
  return data as TrackingScript
}

/** Website-wide switches gate installation; each provider still enforces visitor consent. */
export function startInstalledTracking() {
  if (!googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview')) return () => {}
  const starts = { google_analytics: startGoogleAnalytics, gtm: startGoogleTagManager, hyros: startHyros, yespo: startYespo }
  const running = new Map<TrackingProvider, () => void>()
  let disposed = false
  let pending = false
  const refresh = async () => {
    if (disposed || pending) return
    pending = true
    let rows: TrackingScript[] = []
    try { rows = await readTrackingScripts() } catch {
      // A failed first read starts nothing; a transient outage must not reload an active visit.
      pending = false
      return
    }
    pending = false
    if (disposed) return
    for (const [provider] of TRACKING_SCRIPTS) {
      const enabled = rows.some(row => row.provider === provider && row.enabled === true)
      if (enabled && !running.has(provider)) running.set(provider, starts[provider]())
      if (!enabled && running.has(provider)) { running.get(provider)?.(); running.delete(provider) }
    }
  }
  void refresh()
  const timer = window.setInterval(() => { void refresh() }, 60_000)
  const focus = () => { if (document.visibilityState === 'visible') void refresh() }
  document.addEventListener('visibilitychange', focus)
  return () => {
    disposed = true
    clearInterval(timer)
    document.removeEventListener('visibilitychange', focus)
    running.forEach(stop => stop())
    running.clear()
  }
}