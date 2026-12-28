import { canTrack, onConsentChange, readChoice } from './consent'
import { googleAnalyticsPublicHost } from './googleAnalytics'
import { reloadAdvertisingPage } from './advertisingReload'

export const YESPO_SCRIPT_URL = 'https://statics.yespo.io/scripts/906FD9BB03884FC2ADCC9EDCD633B4DE.js'
type YespoQueue = {
  (...args: unknown[]): void
  q?: IArguments[]
  c?: (args: IArguments) => void
}

/** Preserve the supplied Yespo queue shape before its asynchronous script arrives. */
function initializeYespo() {
  const target = window as unknown as { eS?: YespoQueue }
  if (!target.eS) {
    const queue: YespoQueue = function () { queue.c?.(arguments) }
    queue.q = []
    queue.c = function () { queue.q?.push(arguments) }
    target.eS = queue
  }
  target.eS('init')
}

export function startYespo() {
  if (typeof window === 'undefined' || !googleAnalyticsPublicHost(location.hostname) ||
      new URLSearchParams(location.search).has('preview')) return () => {}
  let disposed = false
  let inserted = false
  let reloading = false
  const reset = () => {
    if (!inserted || reloading) return
    reloading = true
    reloadAdvertisingPage()
  }
  const load = async () => {
    if (disposed || reloading) return
    if (readChoice('advertising') === 'denied') { reset(); return }
    const allowed = await canTrack('advertising')
    if (disposed || reloading) return
    if (!allowed || readChoice('advertising') === 'denied') { reset(); return }
    if (document.querySelector(`script[src="${YESPO_SCRIPT_URL}"]`)) return
    initializeYespo()
    const script = document.createElement('script')
    script.id = 'hub-yespo'
    script.async = true
    script.src = YESPO_SCRIPT_URL
    inserted = true
    document.head.appendChild(script)
  }
  void load()
  const stop = onConsentChange(() => { void load() })
  return () => { disposed = true; stop(); reset() }
}