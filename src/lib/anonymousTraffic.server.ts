import { z } from 'zod'
import { agentBotReason, VIEW_KINDS, VIEW_SOURCES } from '../../supabase/functions/record-view/rules'

const input = z.object({
  _kind: z.enum(VIEW_KINDS),
  _slug: z.string().regex(/^[a-z0-9-]{1,200}$/),
  _source: z.enum(VIEW_SOURCES),
  _seconds: z.number().int().min(5).max(1800).optional(),
  automated: z.boolean(),
  visitor: z.string().uuid().optional(),
  visitorOnly: z.literal(true).optional(),
  /** The page was opened through an old-site filter link; the address itself is never sent. */
  legacy: z.literal(true).optional(),
  detail: z.object({
    view: z.string().uuid(), tab: z.string().uuid().optional(),
    path: z.string().max(500).optional(), host: z.string().max(100).optional(), referrer: z.string().max(500).optional(),
    languages: z.string().max(200).optional(), timezone: z.string().max(64).optional(),
    screen: z.string().max(24).optional(), viewport: z.string().max(24).optional(), platform: z.string().max(64).optional(), navigation: z.string().max(24).optional(),
    dpr: z.number().min(0).max(20).optional(), touch: z.number().int().min(0).max(100).optional(),
    cores: z.number().int().min(0).max(1024).optional(), memory: z.number().min(0).max(1024).optional(),
  }).strict().optional(),
}).strict()
type Detail = NonNullable<z.infer<typeof input>['detail']>
export type TrafficLogRow = Record<string, string | number | boolean | null | Record<string, string | number | boolean>>
/** Saves one row per view while an Admin has the Traffic Log on; the database ignores it otherwise. */
export type TrafficLogger = {
  /** Whether the log is on now; the browser sends details only after a yes. */
  active: () => PromiseLike<boolean>
  view: (row: TrafficLogRow) => PromiseLike<unknown>
  time: (view: string, seconds: number) => PromiseLike<unknown>
}
const CF_KEYS = ['country', 'region', 'regionCode', 'city', 'postalCode', 'continent', 'isEUCountry', 'timezone', 'latitude', 'longitude', 'asn', 'asOrganization', 'colo', 'httpProtocol', 'tlsVersion', 'tlsCipher', 'clientTcpRtt'] as const

function logRow(request: Request, detail: Detail, kind: string, slug: string, claimed: string, source: string, bot: string | null, automated: boolean): TrafficLogRow {
  const h = request.headers
  const edge = ((request as Request & { cf?: Record<string, unknown> }).cf ?? {}) as Record<string, unknown>
  const cf: Record<string, string | number | boolean> = {}
  for (const key of CF_KEYS) {
    const value = edge[key]
    if (typeof value === 'string') cf[key] = value.slice(0, 200)
    else if (typeof value === 'number' || typeof value === 'boolean') cf[key] = value
  }
  const headers: Record<string, string> = {}
  let kept = 0
  h.forEach((value, key) => {
    if (kept >= 60 || /^(cookie|authorization|content-length)$/i.test(key)) return
    headers[key] = value.slice(0, 300); kept += 1
  })
  const text = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? String(value).slice(0, 200) : null
  return {
    view_id: detail.view, tab_id: detail.tab ?? null, kind, slug, path: detail.path ?? null, host: detail.host ?? null,
    claimed_source: claimed, source, bot_reason: bot, referrer: detail.referrer ?? null,
    ip: (h.get('cf-connecting-ip') || h.get('x-real-ip') || (h.get('x-forwarded-for') || '').split(',')[0] || '').trim().slice(0, 64) || null,
    country: text(edge['country']) || h.get('cf-ipcountry'), region: text(edge['region']), city: text(edge['city']),
    asn: text(edge['asn']), network: text(edge['asOrganization']),
    user_agent: (h.get('user-agent') || '').slice(0, 1000) || null, accept_language: (h.get('accept-language') || '').slice(0, 200) || null,
    languages: detail.languages ?? null, timezone: detail.timezone ?? null, screen: detail.screen ?? null, viewport: detail.viewport ?? null,
    dpr: detail.dpr ?? null, touch: detail.touch ?? null, cores: detail.cores ?? null, memory: detail.memory ?? null,
    platform: detail.platform ?? null, navigation: detail.navigation ?? null, webdriver: automated, headers, cf,
  }
}
const pages = new Set(['home', 'blog', 'podcast', 'knowledge-base', 'biohackers', 'reports', 'social'])
const ALLOWED_HOSTS = new Set(['www.biohackers.world', 'biohackers.world', 'biohacking-hub.lovable.app'])
type Counter = (name: 'count_basic_page_view' | 'count_basic_page_time', args: {
  _kind: string; _slug: string; _source: string; _seconds?: number
}) => PromiseLike<{ error: unknown }>

function responseHeaders(origin: string | null, allowed: boolean): Record<string, string> {
  const base: Record<string, string> = { 'Cache-Control': 'no-store' }
  if (origin && allowed) {
    base['Access-Control-Allow-Origin'] = origin
    base['Access-Control-Allow-Methods'] = 'POST, OPTIONS'
    base['Access-Control-Allow-Headers'] = 'Content-Type'
    base['Access-Control-Max-Age'] = '86400'
    base['Vary'] = 'Origin'
  }
  return base
}

/** Only the resulting source category reaches the counters. Address, agent and browser details go to `log` alone, which saves them only while an Admin has the Traffic Log on. */
export async function recordAnonymousTraffic(request: Request, count: Counter, log?: TrafficLogger, visitorCount?: (token: string, section: string, source: string) => PromiseLike<{ error: unknown }>): Promise<Response> {
  // Refuse cross-site browser submissions. Proxy hostnames may differ from the public Origin.
  const origin = request.headers.get('origin')
  let allowedOrigin = true
  if (origin) {
    let host: string
    try { host = new URL(origin).hostname.toLowerCase() } catch { return new Response(null, { status: 403, headers: responseHeaders(null, false) }) }
    const own = new URL(request.url).hostname
    allowedOrigin = host === own || ALLOWED_HOSTS.has(host)
    if (!allowedOrigin) return new Response(null, { status: 403, headers: responseHeaders(null, false) })
  }
  const headers = responseHeaders(origin, allowedOrigin)
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers })
  if (request.method !== 'POST') return new Response(null, { status: 405, headers })
  const contentType = request.headers.get('content-type')?.toLowerCase() ?? ''
  if (!contentType.startsWith('application/json') && !contentType.startsWith('text/plain')) return new Response(null, { status: 415, headers })
  const text = await request.text()
  if (text.length > 2048) return new Response(null, { status: 413, headers })
  let body: unknown
  try { body = JSON.parse(text) } catch { return new Response(null, { status: 400, headers }) }
  const parsed = input.safeParse(body)
  if (!parsed.success || (parsed.data._kind === 'page' && !pages.has(parsed.data._slug))) return new Response(null, { status: 400, headers })
  const { automated, legacy, detail, visitor, visitorOnly, ...args } = parsed.data
  const bot = agentBotReason(request.headers.get('user-agent'), automated, request.headers.get('accept-language')) ?? (legacy ? 'legacy_link' as const : null)
  const source = bot ? 'bot' : args._source
  if (visitorOnly) {
    if (!visitor || detail || args._seconds !== undefined) return new Response(null, { status: 400, headers })
    const section = args._kind === 'topic' ? 'entity' : args._kind === 'problem' || (args._kind === 'page' && ['home', 'social', 'search'].includes(args._slug)) ? 'hub' : args._kind
    try {
      const result = await visitorCount?.(visitor, section, source)
      return new Response(null, { status: result && !result.error ? 204 : 503, headers })
    } catch { return new Response(null, { status: 503, headers }) }
  }
  // A details report follows a view that is already counted, so it only reaches the log.
  if (detail && args._seconds === undefined) {
    try { await log?.view(logRow(request, detail, args._kind, args._slug, args._source, source, bot, automated)) } catch { /* The log never fails a visit. */ }
    return new Response(null, { status: 204, headers })
  }
  try {
    const result = await count(args._seconds === undefined ? 'count_basic_page_view' : 'count_basic_page_time', {
      _kind: args._kind, _slug: args._slug, _source: source,
      ...(args._seconds === undefined ? {} : { _seconds: args._seconds }),
    })
    if (result.error) return new Response(null, { status: 503, headers })
    if (log) {
      try {
        if (detail && args._seconds !== undefined) await log.time(detail.view, args._seconds)
        else if (args._seconds === undefined && await log.active()) return new Response('{"log":true}', { status: 200, headers: { ...headers, 'Content-Type': 'application/json' } })
      } catch { /* The log never fails a visit. */ }
    }
    return new Response(null, { status: 204, headers })
  } catch { return new Response(null, { status: 503, headers }) }
}