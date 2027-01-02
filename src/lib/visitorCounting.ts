import { readChoice } from './consent'
import { anonymousTrafficEndpoint } from './anonymousTraffic'

const KEY = 'hub:anonymous-browser'
const MAX_AGE = 90 * 86_400_000
/** Called only after navigation in the browser; refusal and browser opt-outs take precedence. */
export function anonymousBrowserToken(): string | undefined {
  if (typeof window === 'undefined' || readChoice('analytics') === 'denied') return undefined
  try {
    const now = Date.now()
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (typeof saved?.token === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(saved.token) && typeof saved.at === 'number' && saved.at <= now && now - saved.at < MAX_AGE) return saved.token
    const token = crypto.randomUUID()
    localStorage.setItem(KEY, JSON.stringify({ token, at: now }))
    return token
  } catch { return undefined } // No storage means no reliable deduplication; never invent a count.
}
export function recordAnonymousVisitor(kind: string, slug: string, source: string, legacy: boolean) {
  const visitor = anonymousBrowserToken()
  if (!visitor) return
  void fetch(anonymousTrafficEndpoint(), {
    method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify({ _kind: kind, _slug: slug, _source: source, visitor, visitorOnly: true, automated: navigator.webdriver === true, ...(legacy ? { legacy: true } : {}) }),
  }).catch(() => {})
}
