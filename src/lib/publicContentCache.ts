// Cache only anonymous, light published content; never a user's response or Admin data.
export const PUBLIC_CONTENT_MAX_AGE_MS = 15_000
const MAX_BYTES = 1_000_000
export type ContentCache = Pick<Cache, 'match' | 'put'>

export function validPublicContent(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const v = value as Record<string, unknown>
  return Array.isArray(v['rows']) && Array.isArray(v['features']) && !!v['settings'] && typeof v['settings'] === 'object' && !!v['popular'] && typeof v['popular'] === 'object'
}

export async function cachedPublicContent(options: {
  cache?: ContentCache; key: string; read: () => Promise<unknown>; now?: () => number
}): Promise<unknown> {
  const now = options.now ?? Date.now
  const request = new Request(options.key)
  if (options.cache) {
    try {
      const hit = await options.cache.match(request)
      if (hit) {
        const entry = await hit.json() as { at?: unknown; data?: unknown }
        if (typeof entry.at === 'number' && now() >= entry.at && now() - entry.at < PUBLIC_CONTENT_MAX_AGE_MS && validPublicContent(entry.data)) return entry.data
      }
    } catch { /* An unavailable or damaged cache must not prevent a fresh read. */ }
  }
  // Age starts before the database read, not when a delayed response reaches the cache.
  const at = now()
  const data = await options.read()
  if (options.cache && validPublicContent(data) && now() - at < PUBLIC_CONTENT_MAX_AGE_MS) {
    const body = JSON.stringify({ at, data })
    if (new TextEncoder().encode(body).byteLength <= MAX_BYTES) {
      try {
        await options.cache.put(request, new Response(body, { headers: {
          'content-type': 'application/json', 'cache-control': 'public, max-age=15',
        } }))
      } catch { /* Cache writes are optional; return the fresh answer. */ }
    }
  }
  return data
}