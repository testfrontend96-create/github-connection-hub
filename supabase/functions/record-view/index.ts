// Records one Hub page view after checking, on the server, whether the visitor is a person or a bot.
import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { agentBotReason, clientAddress, parseView, visitorToken } from './rules.ts'

const reply = (status: number, body?: unknown) => new Response(body === undefined ? null : JSON.stringify(body), {
  status, headers: body === undefined ? corsHeaders : { ...corsHeaders, 'Content-Type': 'application/json' },
})

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (request.method !== 'POST') return reply(405, { error: 'POST only' })
  let body: unknown
  try { body = await request.json() } catch { return reply(400, { error: 'Invalid JSON' }) }
  const parsed = parseView(body)
  if ('error' in parsed) return reply(400, { error: `Invalid ${parsed.error}` })
  const { view } = parsed

  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return reply(500, { error: 'Not configured' })

  // The platform relay drops the browser's User-Agent header, so the page reports it in the body.
  const agent = request.headers.get('user-agent') || view.agent
  const reason = agentBotReason(agent, view.automated, request.headers.get('accept-language'))
  const visitor = await visitorToken(key, new Date().toISOString().slice(0, 10), clientAddress(request.headers.get('sb-forwarded-for'), request.headers.get('x-forwarded-for')), agent)

  const { error } = await createClient(url, key, { auth: { persistSession: false } }).rpc('record_page_view', {
    _kind: view.kind, _slug: view.slug, _source: view.source, _referrer: view.referrer,
    _visit: view.visit, _visitor: visitor, _reason: reason, _agent: agent,
  })
  if (error) { console.error('record_page_view failed', error.message); return reply(500, { error: 'Not saved' }) }
  return reply(204)
})
