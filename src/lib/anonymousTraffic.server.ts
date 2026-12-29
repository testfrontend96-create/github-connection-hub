import { z } from 'zod'
import { agentBotReason, VIEW_KINDS, VIEW_SOURCES } from '../../supabase/functions/record-view/rules'

const input = z.object({
  _kind: z.enum(VIEW_KINDS),
  _slug: z.string().regex(/^[a-z0-9-]{1,200}$/),
  _source: z.enum(VIEW_SOURCES),
  _seconds: z.number().int().min(5).max(1800).optional(),
  automated: z.boolean(),
}).strict()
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

/** Only the resulting source category reaches Cloud. No address, agent, cookie or token is saved. */
export async function recordAnonymousTraffic(request: Request, count: Counter): Promise<Response> {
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
  const { automated, ...args } = parsed.data
  const bot = agentBotReason(request.headers.get('user-agent'), automated, request.headers.get('accept-language'))
  const source = bot ? 'bot' : args._source
  try {
    const result = await count(args._seconds === undefined ? 'count_basic_page_view' : 'count_basic_page_time', {
      _kind: args._kind, _slug: args._slug, _source: source,
      ...(args._seconds === undefined ? {} : { _seconds: args._seconds }),
    })
    return new Response(null, { status: result.error ? 503 : 204, headers })
  } catch { return new Response(null, { status: 503, headers }) }
}