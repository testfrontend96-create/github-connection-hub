import { canTrack, onConsentChange, readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { reloadAdvertisingPage } from './advertisingReload'

const HYROS_URL = 'https://222443.t.hyros.com/v1/lst/universal-script'
const HYROS_PRODUCT_HASH = 'f355d93cf174aa8a51eab33ca7e1af24b7db024017876257eeb87801f652b294'

export function hyrosScriptUrl(pageUrl: string) {
  return `${HYROS_URL}?ph=${HYROS_PRODUCT_HASH}&tag=!clicked&ref_url=${encodeURIComponent(pageUrl)}`
}

/** Honor the shared regional advertising permission and browser opt-outs. */
export function startHyros() {
  if (typeof window === 'undefined' || !googleAnalyticsPublicHost(location.hostname) ||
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
    if (document.querySelector(`script[src^="${HYROS_URL}"]`)) return
    const script = document.createElement('script')
    script.id = 'hub-hyros'
    script.type = 'text/javascript'
    script.async = true
    script.src = hyrosScriptUrl(document.URL)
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