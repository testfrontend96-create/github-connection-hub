import { supabase } from '../integrations/supabase/client'
import { googleAnalyticsContainer, googleAnalyticsPublicHost, startGoogleAnalytics } from './googleAnalytics'
import { GTM_CONTAINER_ID, startGoogleTagManager } from './googleTagManager'
import { HYROS_ACCOUNT_ID, startHyros } from './hyros'
import { startYespo, YESPO_SCRIPT_ID } from './yespo'

export const TRACKING_SCRIPTS = [
  ['google_analytics', 'Google Analytics', 'Traffic sources and campaign performance, content and engagement analysis, funnel and conversion analysis, and audience segmentation'],
  ['gtm', 'Google Tag Manager (GTM)', 'Analytics and conversion tracking across multiple platforms, remarketing and ad pixel management, event tracking'],
  ['hyros', 'Hyros', 'Server-side, first-party ad attribution platform that links clicks to sales across long, multi-step funnels and sends that revenue picture back to Meta and Google so their algorithms optimize on real conversions. More accurate credit for paid spend where standard browser pixels lose the user.'],
  ['yespo', 'Yespo', 'Customer Data Platform (CDP) to unify first-party customer data into 360° profiles and use it to automate personalized journeys across email, SMS, push, and messaging channels. Turns behavioral data into triggered, personalized campaigns.'],
] as const
export type TrackingProvider = typeof TRACKING_SCRIPTS[number][0]
export type TrackingScript = { provider: TrackingProvider; enabled: boolean; container: string }

export const TRACKING_CONTAINERS: Record<TrackingProvider, { label: string; placeholder: string }> = {
  google_analytics: { label: 'Measurement ID', placeholder: 'G-XXXXXXXXXX' },
  gtm: { label: 'Container ID', placeholder: 'GTM-XXXXXXX' },
  hyros: { label: 'Account ID', placeholder: '222443' },
  yespo: { label: 'Script ID', placeholder: 'Yespo script ID' },
}

export function defaultTrackingContainer(provider: TrackingProvider) {
  if (provider === 'google_analytics') return googleAnalyticsContainer()
  if (provider === 'gtm') return GTM_CONTAINER_ID
  if (provider === 'hyros') return HYROS_ACCOUNT_ID
  return YESPO_SCRIPT_ID
}

export async function readTrackingScripts(): Promise<TrackingScript[]> {
  const { data, error } = await supabase.from('tracking_scripts').select('provider, enabled, container').order('provider')
  if (error || !data) throw new Error('Tracking settings could not be loaded. Please try again.')
  return (data as TrackingScript[]).map(row => ({ ...row, container: row.container || defaultTrackingContainer(row.provider) }))
}

export async function saveTrackingScript({ provider, enabled }: Pick<TrackingScript, 'provider' | 'enabled'>) {
  const { data, error } = await supabase.from('tracking_scripts').update({ enabled }).eq('provider', provider).select('provider, enabled, container').single()
  if (error || !data) throw new Error('The setting was not saved. Please try again.')
  return data as TrackingScript
}

export async function saveTrackingContainer({ provider, container }: { provider: TrackingProvider; container: string }) {
  const value = container.trim()
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(value)) throw new Error('Use 1–128 letters, numbers, hyphens or underscores for the identifier.')
  const { data, error } = await supabase.from('tracking_scripts').update({ container: value }).eq('provider', provider).select('provider, enabled, container').single()
  if (error || !data) throw new Error('The container was not saved. Please try again.')
  return data as TrackingScript
}

/** Website-wide switches gate installation; each provider still enforces visitor consent. */
export function startInstalledTracking() {
  if (!googleAnalyticsPublicHost(location.hostname) || new URLSearchParams(location.search).has('preview')) return () => {}
  const starts = { google_analytics: startGoogleAnalytics, gtm: startGoogleTagManager, hyros: startHyros, yespo: startYespo }
  const running = new Map<TrackingProvider, { container: string; stop: () => void }>()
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
      const row = rows.find(item => item.provider === provider)
      const enabled = row?.enabled === true
      const container = (row?.container || defaultTrackingContainer(provider)).trim()
      const active = running.get(provider)
      if (enabled && container) {
        if (active?.container === container) continue
        active?.stop()
        running.set(provider, { container, stop: starts[provider](container) })
      } else if (active) {
        active.stop()
        running.delete(provider)
      }
    }
  }
  // Trackers wait until the page has finished loading and the browser is idle, so their
  // downloads never compete with the first screen's pictures and page code.
  let started = false
  const begin = () => {
    if (disposed || started) return
    started = true
    void refresh()
  }
  const settle = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(begin, { timeout: 2000 })
    else window.setTimeout(begin, 0)
  }
  if (document.readyState === 'complete') settle()
  else window.addEventListener('load', settle, { once: true })
  const timer = window.setInterval(() => { if (started) void refresh() }, 60_000)
  const focus = () => { if (started && document.visibilityState === 'visible') void refresh() }
  document.addEventListener('visibilitychange', focus)
  return () => {
    disposed = true
    window.removeEventListener('load', settle)
    clearInterval(timer)
    document.removeEventListener('visibilitychange', focus)
    running.forEach(active => active.stop())
    running.clear()
  }
}