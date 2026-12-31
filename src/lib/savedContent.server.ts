import { getRequest } from '@tanstack/react-start/server'
import { cachedPublicContent, type ContentCache } from './publicContentCache'

export async function readSavedContent(light: boolean): Promise<{ data: unknown }> {
  const url = process.env['SUPABASE_URL']
  const key = process.env['SUPABASE_PUBLISHABLE_KEY']
  if (!url || !key) throw new Error('Public content connection is not configured')
  // Always anonymous, even if the incoming request carries an Admin session.
  const read = async () => {
    const headers = new Headers({ apikey: key, 'content-type': 'application/json' })
    if (!key.startsWith('sb_')) headers.set('authorization', `Bearer ${key}`)
    const response = await fetch(`${url}/rest/v1/rpc/hub_page_content`, {
      method: 'POST', headers, body: JSON.stringify({ _light: light }),
      signal: AbortSignal.timeout(3000),
    })
    if (!response.ok) throw new Error(`Public content read failed (${response.status})`)
    return response.json()
  }
  if (!light) return { data: await read() }
  const storage = globalThis.caches as (CacheStorage & { default?: ContentCache }) | undefined
  // Local preview has no edge cache: it continues reading fresh on every request.
  if (!storage?.default) return { data: await read() }
  const origin = new URL(getRequest().url).origin
  const cacheKey = new URL('/__hub-cache/published-light-v1', origin)
  // Separate backend instances and deployments that read a different backend.
  cacheKey.searchParams.set('backend', new URL(url).host)
  return { data: await cachedPublicContent({ cache: storage.default, key: cacheKey.href, read }) }
}