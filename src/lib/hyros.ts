import { canTrack, onConsentChange, readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { reloadAdvertisingPage } from './advertisingReload'

export const HYROS_ACCOUNT_ID = '222443'
const HYROS_PRODUCT_HASH = 'f355d93cf174aa8a51eab33ca7e1af24b7db024017876257eeb87801f652b294'

export function hyrosScriptUrl(pageUrl: string, accountId = HYROS_ACCOUNT_ID) {
  return `https://${encodeURIComponent(accountId.trim())}.t.hyros.com/v1/lst/universal-script?ph=${HYROS_PRODUCT_HASH}&tag=!clicked&ref_url=${encodeURIComponent(pageUrl)}`
}

/** Honor the shared regional advertising permission and browser opt-outs. */
export function startHyros(container = HYROS_ACCOUNT_ID) {
  const accountId = container.trim()
  const baseUrl = `https://${encodeURIComponent(accountId)}.t.hyros.com/v1/lst/universal-script`
  if (!accountId || typeof window === 'undefined' || !googleAnalyticsPublicHost(location.hostname) ||
      new URLSearchParams(location.search).has('preview')) return () => {}
  let disposed = false
  let inserted = false
  let reloading = false
  const reset = () => {
    if (!inserted || reloading) return
    reloading = true
    // Removing a script element cannot stop its installed listeners or pending work.
    reloadAdvertisingPage()
  }
  const load = async () => {
    if (disposed || reloading) return
    if (readChoice('advertising') === 'denied') { reset(); return }
    const allowed = await canTrack('advertising')
    if (disposed || reloading) return
    if (!allowed || readChoice('advertising') === 'denied') { reset(); return }
    if (Array.from(document.scripts).some(script => script.src.startsWith(baseUrl))) return
    const script = document.createElement('script')
    script.id = 'hub-hyros'
    script.type = 'text/javascript'
    script.async = true
    script.src = hyrosScriptUrl(document.URL, accountId)
    inserted = true
    document.head.appendChild(script)
  }
  void load()
  const stop = onConsentChange(() => { void load() })
  return () => {
    disposed = true
    stop()
    // Do not let a public tracking script keep running inside Admin.
    reset()
  }
}