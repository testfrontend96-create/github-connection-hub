import { supabase } from '../integrations/supabase/client'
import { googleAnalyticsPublicHost, startGoogleAnalytics } from './googleAnalytics'
import { startGoogleTagManager } from './googleTagManager'
import { startHyros } from './hyros'
import { startYespo } from './yespo'

export const TRACKING_SCRIPTS = [
  ['google_analytics', 'Google Analytics', 'Traffic sources and campaign performance, content and engagement analysis, funnel and conversion analysis, and audience segmentation'],
  ['gtm', 'Google Tag Manager (GTM)', 'Analytics and conversion tracking across multiple platforms, remarketing and ad pixel management, event tracking'],
  ['hyros', 'Hyros', 'Server-side, first-party ad attribution platform that links clicks to sales across long, multi-step funnels and sends that revenue picture back to Meta and Google so their algorithms optimize on real conversions. More accurate credit for paid spend where standard browser pixels lose the user.'],
  ['yespo', 'Yespo', 'Customer Data Platform (CDP) to unify first-party customer data into 360° profiles and use it to automate personalized journeys across email, SMS, push, and messaging channels. Turns behavioral data into triggered, personalized campaigns.'],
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