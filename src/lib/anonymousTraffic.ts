import { hubPath } from './hubAddress'

const DIRECT_ENDPOINT = 'https://biohacking-hub.lovable.app/api/anonymous-traffic'
const PROXIED_HOSTS = new Set(['www.biohackers.world', 'biohackers.world'])

export function anonymousTrafficEndpoint(hostname = typeof location === 'undefined' ? '' : location.hostname) {
  return PROXIED_HOSTS.has((hostname || '').toLowerCase()) ? DIRECT_ENDPOINT : hubPath('/api/anonymous-traffic')
}

/** Aggregate-only reports; never fall back to the old unchecked direct counter. */
export function sendAnonymousTraffic(args: { _kind: string; _slug: string; _source: string; _seconds?: number }) {
  // text/plain keeps cross-origin keepalive reports from triggering a CORS preflight on pagehide.
  void fetch(anonymousTrafficEndpoint(), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify({ ...args, automated: navigator.webdriver === true }),
  }).catch(() => { /* Measurement never interrupts reading. */ })
}