import { hubPath } from './hubAddress'

/** Aggregate-only reports; never fall back to the old unchecked direct counter. */
export function sendAnonymousTraffic(args: { _kind: string; _slug: string; _source: string; _seconds?: number }) {
  void fetch(hubPath('/api/anonymous-traffic'), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...args, automated: navigator.webdriver === true }),
  }).catch(() => { /* Measurement never interrupts reading. */ })
}