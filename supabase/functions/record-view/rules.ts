// Server-side checks for one page view: what the browser may send, and which visitors are automated.
export const VIEW_KINDS = ['article', 'episode', 'entity', 'biohacker', 'topic', 'problem', 'page'] as const
export const VIEW_SOURCES = ['direct', 'search', 'internal', 'social', 'referral', 'campaign', 'unknown'] as const
export type BotReason = 'known_bot' | 'automation' | 'legacy_link'
export type ViewInput = { kind: string; slug: string; source: string; referrer: string; visit: string | null; automated: boolean; agent: string }

/** Search, AI, social-preview and SEO crawlers that name themselves. In-app browsers (Instagram, LinkedInApp) are people. */
const KNOWN_BOT = /bot\b|bot[\/_-]|crawl|spider|slurp|chatgpt-user|oai-searchbot|perplexity|claude-(user|web|searchbot)|anthropic|bytespider|google-extended|googleother|google-inspectiontool|mediapartners-google|google-read-aloud|bingpreview|facebookexternalhit|meta-external|whatsapp|embedly|ia_archiver|archive\.org|cohere-ai|diffbot|prerender|rendertron|screaming frog|sitebulb|lighthouse|pagespeed|gtmetrix|pingdom|uptime|statuscake|monitor|scanner/i
/** Scripted browsers and HTTP libraries. */
const AUTOMATION = /headless|playwright|puppeteer|selenium|phantomjs|cypress|electron|python|curl|wget|httpclient|axios|go-http|java\/|okhttp|node-fetch|node\.js|undici|scrapy|libwww|postman|insomnia/i

/** A named crawler, an automation tool, or a request no ordinary browser would send; null for people. */
export function agentBotReason(userAgent: string | null | undefined, automated: boolean, acceptLanguage: string | null | undefined): BotReason | null {
  const agent = (userAgent || '').trim()
  if (agent && KNOWN_BOT.test(agent)) return 'known_bot'
  if (automated || !agent || AUTOMATION.test(agent)) return 'automation'
  // Every real browser states its languages on each request; bare scripted ones often do not.
  if (!(acceptLanguage || '').trim()) return 'automation'
  return null
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** Returns the cleaned view, or the name of the first field that is not acceptable. */
export function parseView(body: unknown): { view: ViewInput } | { error: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>
  if (typeof b['kind'] !== 'string' || !(VIEW_KINDS as readonly string[]).includes(b['kind'])) return { error: 'kind' }
  if (typeof b['slug'] !== 'string' || !/^[a-z0-9-]{1,200}$/.test(b['slug'])) return { error: 'slug' }
  if (typeof b['source'] !== 'string' || !(VIEW_SOURCES as readonly string[]).includes(b['source'])) return { error: 'source' }
  const referrer = b['referrer'] == null ? '' : b['referrer']
  if (typeof referrer !== 'string' || referrer.length > 500) return { error: 'referrer' }
  const visit = b['visit'] == null || b['visit'] === '' ? null : b['visit']
  if (visit !== null && (typeof visit !== 'string' || !UUID.test(visit))) return { error: 'visit' }
  const agent = b['agent'] == null ? '' : b['agent']
  if (typeof agent !== 'string' || agent.length > 1000) return { error: 'agent' }
  return { view: { kind: b['kind'], slug: b['slug'], source: b['source'], referrer, visit, automated: b['automated'] === true, agent } }
}

/** The platform's own header carries the visitor's address; the generic chain starts with a relay, so it is only the fallback. */
export function clientAddress(platformForwardedFor: string | null | undefined, forwardedFor?: string | null): string {
  return ((platformForwardedFor || forwardedFor || '').split(',')[0] || '').trim()
}

/** Anonymous token that changes every day, so bursts can be spotted without keeping an address. */
export async function visitorToken(secret: string, day: string, address: string, userAgent: string): Promise<string | null> {
  if (!secret || !address) return null
  const bytes = new TextEncoder().encode(`${secret}|${day}|${address}|${userAgent}`)
  const digest = await crypto.subtle.digest('SHA-256', bytes)
  return [...new Uint8Array(digest)].slice(0, 16).map(b => b.toString(16).padStart(2, '0')).join('')
}
