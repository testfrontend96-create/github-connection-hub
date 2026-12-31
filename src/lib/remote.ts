import { readChoice } from './consent'
import { isLikelyBot, shouldCountView, type ViewKind } from './viewTarget'
import { arrivedOnLegacyLink, currentTrafficArrival, currentVisit } from './trafficSource'
import { recordView, viewRecord } from './viewRecorder'
// Content edits made in the admin panel, loaded before the site renders.
// Built-in JSON stays the base; rows here add, replace, hide or delete items.
import { supabase } from '../integrations/supabase/client'
import { APPLE_LOOKUP_URL, parseAppleLinkCatalog, setPlatformLinkCatalog, withBrowserAppleLinks, type PlatformCatalog } from './platformCatalog'
import { clearSnapshot, contentChanged } from './remoteCache'
import { contentDetail, slimContent, type ContentDetail, type DetailKind } from './contentWeight'
import { checkSiteVersion } from './siteVersion'
import { readSavedContent } from './savedContent'

// A first visit waits this long for the podcast services before showing built-in episodes.
const FIRST_VISIT_WAIT_MS = 2500
// A tab left open asks for fresh content again when the visitor returns to it.
const RECHECK_MS = 5 * 60 * 1000
// Switching pages asks too, at most this often, so browsing stays cheap.
export const PAGE_RECHECK_MS = 60 * 1000

export type ContentRow = {
  kind: string
  slug: string
  data: Record<string, any>
  visible: boolean
  deleted: boolean
  sort: number | null
  updated_at?: string
}
export type HomeFeature = { slot: string; mode: 'latest' | 'popular' | 'pinned'; item_kind: string | null; item_slug: string | null }

type Remote = {
  rows: ContentRow[]
  features: HomeFeature[]
  settings: Record<string, any>
  popular: Record<string, string[]>
  feedEpisodes: Record<string, any>[]
}
// `slim` marks the light copy every page starts from (contentWeight.ts).
type Loaded = Remote & { links: PlatformCatalog; slim?: boolean }

const EMPTY: Remote = { rows: [], features: [], settings: {}, popular: {}, feedEpisodes: [] }
let remote: Remote = EMPTY
// What the open page was rendered from, compared with later background loads.
let rendered: Loaded | null = null
let lastCheck = 0
let checking = false
const changeListeners = new Set<() => void>()
const replaceListeners = new Set<() => void>()
let refreshing: Promise<void> | null = null

const withTimeout = <T,>(p: PromiseLike<T>, ms: number): Promise<T | null> =>
  Promise.race([Promise.resolve(p), new Promise<null>((r) => setTimeout(() => r(null), ms))])

/**
 * One full load. A part that does not answer in time keeps its previous value,
 * so a slow service never erases content the visitor already has.
 */
async function fetchRemote(previous: Loaded | null, functionsMs: number, light = false): Promise<{ loaded: Loaded; complete: boolean }> {
  const onServer = typeof window === 'undefined'
  const [saved, feed, platform, apple] = await Promise.all([
    // Saved items, story selections, settings and the popular lists arrive in one database answer.
    withTimeout(readSavedContent(light), 3000),
    withTimeout(supabase.functions.invoke('podcast-feed', { method: 'GET' }), functionsMs),
    withTimeout(supabase.functions.invoke('platform-links', { method: 'GET' }), functionsMs),
    // Apple sometimes refuses server requests, so the browser asks Apple directly too.
    // The server skips it: the links service above already asked from a server.
    onServer ? null : withTimeout(fetch(APPLE_LOOKUP_URL).then((r) => (r.ok ? r.text() : '{}')).then(parseAppleLinkCatalog).catch(() => ({})), Math.min(functionsMs, 4500)),
  ])
  const db = saved?.data && typeof saved.data === 'object' && !Array.isArray(saved.data) ? (saved.data as Partial<Remote>) : null
  const rows = Array.isArray(db?.rows) ? (db.rows as ContentRow[]) : null
  const lists = db?.popular
  const episodes = (feed?.data as any)?.episodes
  const serverLinks = (platform?.data as any)?.links
  const loaded: Loaded = {
    rows: rows ?? previous?.rows ?? [],
    features: (Array.isArray(db?.features) ? db.features : null) ?? previous?.features ?? [],
    settings: db?.settings ?? previous?.settings ?? {},
    popular: {
      article: lists?.['article'] ?? previous?.popular['article'] ?? [],
      episode: lists?.['episode'] ?? previous?.popular['episode'] ?? [],
      social: lists?.['social'] ?? previous?.popular['social'] ?? [],
    },
    feedEpisodes: Array.isArray(episodes) && episodes.length ? episodes : previous?.feedEpisodes ?? [],
    links: serverLinks ? withBrowserAppleLinks(serverLinks, apple ?? {}) : withBrowserAppleLinks(previous?.links ?? {}, apple ?? {}),
  }
  const complete = !!rows && Array.isArray(episodes) && !!serverLinks
  // A part that kept the light copy's value is still light.
  if (light || (previous?.slim && !(rows && Array.isArray(episodes) && episodes.length))) loaded.slim = true
  return { loaded, complete }
}

// The editor preview swaps changed code into the open page. That starts this
// file afresh, so the content in use is kept on the page itself and picked up
// again; otherwise the page would fall back to the built-in content until reloaded.
const openPage = typeof window === 'undefined' ? null : (window as unknown as { __hubContentInUse?: Loaded; __hubOnReturn?: () => void })

function onTabReturn() {
  if (document.visibilityState === 'visible' && Date.now() - lastCheck > RECHECK_MS) void refreshInBackground()
}
/** Asks for fresh content when the visitor comes back to the tab; the newest copy of this file always answers. */
function watchTabReturn() {
  if (!openPage || typeof document === 'undefined') return
  const first = !openPage.__hubOnReturn
  openPage.__hubOnReturn = onTabReturn
  if (first) document.addEventListener('visibilitychange', () => openPage.__hubOnReturn?.())
}

function render(loaded: Loaded) {
  const { links, ...content } = loaded
  remote = content
  rendered = loaded
  if (openPage) openPage.__hubContentInUse = loaded
  setPlatformLinkCatalog(links)
}
if (openPage?.__hubContentInUse) {
  render(openPage.__hubContentInUse)
  if (openPage.__hubOnReturn) watchTabReturn()
}

// "Most popular" shifts with every visit, so it never counts as a content change.
// Both sides are compared as light copies: a page starts from one, and text only
// a detail page shows reaches that page through its own loader.
const comparable = (loaded: Loaded) => {
  const { popular: _popular, links: _links, slim: _slim, ...content } = slimContent(loaded)
  return content
}

/**
 * Fetches the latest content without holding up the page. Once it has fully
 * arrived it replaces what the open page reads, and listeners redraw the page
 * when anything a visitor can see has changed (see liveContent.ts).
 */
function refreshInBackground(): Promise<void> {
  if (refreshing) return refreshing
  lastCheck = Date.now()
  void checkSiteVersion()
  refreshing = (async () => {
    try {
      const before = rendered
      const { loaded } = await fetchRemote(before, 9000)
      render(loaded)
      const changed = !!before && contentChanged(comparable(loaded), comparable(before))
      ;(changed ? changeListeners : replaceListeners).forEach((listener) => listener())
    } catch { /* keep what is on screen */ }
    finally { refreshing = null }
  })()
  return refreshing
}

/** Called on every page switch: a background check, at most once per PAGE_RECHECK_MS. */
export function checkForNewContent(now = Date.now()) {
  if (now - lastCheck >= PAGE_RECHECK_MS) void refreshInBackground()
}

/** Runs `listener` whenever a background load has replaced the content, changed or not. */
export function onContentReplaced(listener: () => void) {
  replaceListeners.add(listener)
  return () => { replaceListeners.delete(listener) }
}

/** True while the pages read the light copy, without the text only detail pages show. */
export const contentIsSlim = () => !!rendered?.slim

/** Admin edits whole items, so it waits for the full content and never starts from the light copy. */
export async function ensureFullContent() {
  if (!rendered?.slim) return
  await refreshInBackground()
  if (rendered?.slim) throw new Error('The full content could not be loaded')
}

/** In the browser: the text left out of the light copy, once the full content is here; undefined before that. */
export const localDetail = (kind: DetailKind, key: string): ContentDetail | undefined =>
  rendered && !rendered.slim ? contentDetail(rendered, kind, key) : undefined

/** Runs `listener` after newer content has replaced what the pages read. */
export function onContentChange(listener: () => void) {
  changeListeners.add(listener)
  return () => { changeListeners.delete(listener) }
}

/**
 * Loads current published content, never a browser snapshot from a prior visit.
 * Built-in content is only the fallback when a service is unavailable.
 */
export async function loadRemote(): Promise<void> {
  watchTabReturn()
  clearSnapshot()
  try {
    const { loaded, complete } = await fetchRemote(null, FIRST_VISIT_WAIT_MS)
    render(loaded)
    lastCheck = Date.now()
    if (!complete) void refreshInBackground()
  } catch {
    remote = EMPTY
  }
}

// ---- Server-drawn pages ---------------------------------------------------
// The server loads the same content the browser used to fetch before drawing,
// so a page arrives complete. The browser then starts from that exact copy.

export type HubContent = Loaded

/**
 * Public documents may reuse anonymous published content for up to 15 seconds
 * at the serving location. Full Admin reads and browser refreshes stay uncached.
 * Pages get the light copy; `full` (Admin) gets everything.
 */
export async function loadServerContent(_now = Date.now(), full = false): Promise<Loaded> {
  try {
    const { loaded } = await fetchRemote(null, FIRST_VISIT_WAIT_MS, !full)
    return full ? loaded : slimContent(loaded)
  } catch {
    return { ...EMPTY, links: {} }
  }
}

/**
 * On the server: what the light copy left out for one item. Reads only that
 * item, so a detail page does not wait for the whole content a second time.
 */
export async function serverDetail(kind: DetailKind, key: string): Promise<ContentDetail> {
  try {
    if (kind === 'episode') {
      const feed = await withTimeout(supabase.functions.invoke('podcast-feed', { method: 'GET' }), FIRST_VISIT_WAIT_MS)
      const episodes = (feed?.data as any)?.episodes
      return contentDetail({ rows: [], feedEpisodes: Array.isArray(episodes) ? episodes : [] }, kind, key)
    }
    const found = await withTimeout(supabase.from('content_items').select('kind,slug,data').eq('kind', kind).eq('slug', key).limit(1), 3000)
    return contentDetail({ rows: (found?.data as ContentRow[] | null) ?? [], feedEpisodes: [] }, kind, key)
  } catch {
    return null
  }
}

/** What the pages are currently drawn from (the built-in content before any load). */
export const currentContent = (): Loaded => rendered ?? { ...EMPTY, links: {} }

/** Makes the pages read `loaded`. True when it replaced what they were reading, so lists need rebuilding. */
export function adoptContent(loaded: Loaded): boolean {
  if (rendered === loaded) return false
  render(loaded)
  return true
}

let liveStarted = false
/** Browser only, once: keeps the open page fresh after it has taken over the server-drawn copy. */
export function startLiveContent() {
  if (liveStarted || typeof document === 'undefined') return
  liveStarted = true
  clearSnapshot()
  watchTabReturn()
  // The fresh server copy lacks the browser's own Apple lookup.
  // It is refreshed only once the page has finished loading and the browser is idle,
  // so the download never competes with the first screen's pictures and page code.
  const begin = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => { void refreshInBackground() }, { timeout: 4000 })
    else window.setTimeout(() => { void refreshInBackground() }, 1500)
  }
  if (document.readyState === 'complete') begin()
  else window.addEventListener('load', begin, { once: true })
}

/** Forgets the saved copy, so the next load or page switch fetches everything fresh (after publishing edits). */
export const forgetSavedContent = () => { clearSnapshot(); lastCheck = 0 }

export const remoteRows = (kind: string) => remote.rows.filter((r) => r.kind === kind)
export const feedEpisodes = () => remote.feedEpisodes
export const homeFeature = (slot: string) => remote.features.find((f) => f.slot === slot)
export const siteSetting = <T = any,>(key: string): T | undefined => remote.settings[key]
export const popular = (kind: 'article' | 'episode' | 'social') => remote.popular[kind] ?? []

/** Records one page view for "most popular" (fire-and-forget). */
export function trackView(kind: ViewKind, slug: string) {
  if (typeof window === 'undefined' || !slug || readChoice('analytics') !== 'granted') return
  const key = `hv2:${kind}:${slug}`
  const now = Date.now()
  if (!shouldCountView(sessionStorage.getItem(key), now)) return
  sessionStorage.setItem(key, String(now))
  recordView(viewRecord(kind, slug, currentTrafficArrival(), currentVisit(), isLikelyBot(navigator.userAgent, navigator.webdriver) || arrivedOnLegacyLink(), navigator.userAgent || ''))
}

/** Saves a public form entry (Update list, newsletter) for the admin Inbox. */
export async function submitEntry(kind: 'biohacker' | 'newsletter', data: Record<string, any>) {
  const { error } = await supabase.from('submissions').insert({ kind, data })
  if (error) throw new Error(error.message)
}
