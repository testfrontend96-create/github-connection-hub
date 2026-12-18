/** Decides which Hub pages count as a view, and which visitors are automated. */
export type ViewKind = 'article' | 'episode' | 'entity' | 'biohacker' | 'topic' | 'problem' | 'page'
export type ViewTarget = { kind: ViewKind; slug: string }

const BOT_AGENT = /bot|crawl|spider|slurp|headless|playwright|puppeteer|selenium|phantomjs|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|scanner|bingpreview|facebookexternalhit|whatsapp|embedly|python|curl|wget|httpclient|axios|go-http|java\/|okhttp|node-fetch|scrapy/i

/** Automated visitors that identify themselves, or browsers driven by automation software. */
export function isLikelyBot(userAgent: string | undefined | null, webdriver?: boolean): boolean {
  return webdriver === true || !userAgent || BOT_AGENT.test(userAgent)
}

const PAGES: Record<string, string> = {
  '/': 'home', '/blog': 'blog', '/podcast': 'podcast', '/knowledge-base': 'knowledge-base',
  '/biohackers': 'biohackers', '/reports': 'reports', '/social': 'social', '/about': 'about', '/search': 'search',
}
const DETAIL: Record<string, ViewKind> = { knowledge: 'entity', biohackers: 'biohacker', topics: 'topic', problems: 'problem' }

/** Article and episode pages record their own views, so they return null here. */
export function viewTarget(path: string): ViewTarget | null {
  const clean = path.split(/[?#]/, 1)[0].replace(/\/+$/, '') || '/'
  if (PAGES[clean]) return { kind: 'page', slug: PAGES[clean] }
  const m = /^\/([a-z-]+)\/([a-z0-9-]{1,200})$/.exec(clean)
  return m && DETAIL[m[1]] ? { kind: DETAIL[m[1]], slug: m[2] } : null
}

/** Every public page whose reading time is measured: the counted pages plus articles and episodes. */
export function timeTarget(path: string): ViewTarget | null {
  const own = viewTarget(path)
  if (own) return own
  const clean = path.split(/[?#]/, 1)[0].replace(/\/+$/, '')
  const m = /^\/(articles|podcast)\/([a-z0-9-]{1,200})$/.exec(clean)
  return m ? { kind: m[1] === 'articles' ? 'article' : 'episode', slug: m[2] } : null
}
