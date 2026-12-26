import { readChoice } from './consent'
// Sends one page view to the server-side bot check, falling back to a direct save if that is unreachable.
import { supabase } from '../integrations/supabase/client'
import { pageViewArrival, type TrafficArrival } from './trafficSource'
import type { ViewKind } from './viewTarget'

const ENDPOINT = `${import.meta.env['VITE_SUPABASE_URL']}/functions/v1/record-view`
const KEY = import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY']

export type ViewRecord = { kind: ViewKind; slug: string; source: string; referrer: string; visit: string | null; automated: boolean; agent: string }

/** `automated` is always an explicit boolean: browsers without the indicator would otherwise drop the field. */
export function viewRecord(kind: ViewKind, slug: string, arrival: TrafficArrival, visit: string, automated: boolean | undefined, agent = ''): ViewRecord {
  return { kind, slug, source: arrival.source === 'bot' ? 'unknown' : arrival.source, referrer: arrival.referrer, visit: visit || null, automated: automated === true, agent: agent.slice(0, 1000) }
}

/** Fire-and-forget; counting never interrupts reading. */
export function recordView(record: ViewRecord) {
  if (readChoice('analytics') !== 'granted') return
  const direct = () => {
    if (readChoice('analytics') !== 'granted') return Promise.resolve()
    const { source, referrer } = pageViewArrival({ source: record.source as TrafficArrival['source'], referrer: record.referrer }, record.automated)
    return supabase.from('page_views').insert({ kind: record.kind, slug: record.slug, source, referrer }).then(() => {}, () => {})
  }
  fetch(ENDPOINT, {
    method: 'POST', keepalive: true, body: JSON.stringify(record),
    headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, 'Content-Type': 'application/json' },
  }).then(response => (response.ok ? undefined : direct()), direct).catch(() => {})
}
