import { z } from 'zod'
import { agentBotReason, VIEW_KINDS, VIEW_SOURCES } from '../../supabase/functions/record-view/rules'

const input = z.object({
  _kind: z.enum(VIEW_KINDS),
  _slug: z.string().regex(/^[a-z0-9-]{1,200}$/),
  _source: z.enum(VIEW_SOURCES),
  _seconds: z.number().int().min(5).max(1800).optional(),
  automated: z.boolean(),
}).strict()
const pages = new Set(['home', 'blog', 'podcast', 'knowledge-base', 'biohackers', 'reports', 'social', 'about', 'search'])
type Counter = (name: 'count_basic_page_view' | 'count_basic_page_time', args: {
  _kind: string; _slug: string; _source: string; _seconds?: number
}) => PromiseLike<{ error: unknown }>

/** Only the resulting source category reaches Cloud. No address, agent, cookie or token is saved. */
export async function recordAnonymousTraffic(request: Request, count: Counter): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' }
  if (request.method !== 'POST') return new Response(null, { status: 405, headers })
  // Refuse cross-site browser submissions. Proxy hostnames may differ from the public Origin.
  const origin = request.headers.get('origin')
  if (origin) {
    let host: string
    try { host = new URL(origin).hostname } catch { return new Response(null, { status: 403, headers }) }
    const own = new URL(request.url).hostname
    if (host !== own && !['www.biohackers.world', 'biohackers.world', 'biohacking-hub.lovable.app'].includes(host)) {
      return new Response(null, { status: 403, headers })
    }
  }
  if (!request.headers.get('content-type')?.startsWith('application/json')) return new Response(null, { status: 415, headers })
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