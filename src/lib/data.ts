// Data + knowledge-graph layer — a faithful TypeScript port of the relationship
// resolution in the original build.py. The JSON content is reused verbatim; the
// edges declared one-directionally in the data are made symmetric here and every
// inbound blog/podcast/report/how-to reference is attached, exactly as the Python
// generator did.
import instagramRaw from '../data/instagram.json'
import instagramDecember30 from '../assets/instagram/DhlWpi3FsEV.webp.asset.json'
import instagramDecember28 from '../assets/instagram/Dhf5CN_lt0u.webp.asset.json'
import instagramDecember26 from '../assets/instagram/DhbW6kYE2Tq.webp.asset.json'
import instagramDecember25 from '../assets/instagram/DhYc5fiEwXL.webp.asset.json'
import instagramDecember23Tree from '../assets/instagram/DhTiMmMEjKu.webp.asset.json'
import instagramDecember23Nutmeg from '../assets/instagram/DhTZcn2khfv.webp.asset.json'
import instagramDecember21 from '../assets/instagram/DhOF6J6CLPh.webp.asset.json'
import instagramDecember20 from '../assets/instagram/DhLwm7wkpSu.webp.asset.json'
import instagramDecember18 from '../assets/instagram/DhGY04HkbzM.webp.asset.json'
import instagramDecember17 from '../assets/instagram/DhEJD5rE2aE.webp.asset.json'
import instagramDecember16 from '../assets/instagram/DhBsD6ECK0F.webp.asset.json'
import instagramDecember14 from '../assets/instagram/Dg8Q_R_E7lz.webp.asset.json'
import instagramDecember13 from '../assets/instagram/Dg6HrWIESgI.webp.asset.json'
import instagramDecember12 from '../assets/instagram/Dg3aksmEqpu.webp.asset.json'
import instagramDecember11 from '../assets/instagram/Dg0SWOKiObq.webp.asset.json'
import instagramDecember10 from '../assets/instagram/DgxqMxniK5Y.webp.asset.json'
import instagramDecember9 from '../assets/instagram/DgvCgtHCP6O.webp.asset.json'
import instagramDecember8 from '../assets/instagram/DgsZhZqCBOk.webp.asset.json'
import instagramDecember7 from '../assets/instagram/DgqFivtCGUM.webp.asset.json'
import instagramDecember5 from '../assets/instagram/DglCf1tCFBS.webp.asset.json'
import instagramDecember4 from '../assets/instagram/DgiRuZJlS1k.webp.asset.json'
import instagramEarlierBedtime from '../assets/instagram/earlier-bedtime.webp.asset.json'
import instagramPeptides from '../assets/instagram/peptides-full.webp.asset.json'
import instagramPeptidesSlideTwo from '../assets/instagram/peptides-slide-two.webp.asset.json'
import instagramNovember11 from '../assets/instagram/Dfnqi_XjTgW.webp.asset.json'
import instagramNovember10 from '../assets/instagram/DflFz4MjWeH.webp.asset.json'
import instagramNovember9 from '../assets/instagram/DfihBiqDfu5.webp.asset.json'
import { KINDS, upgradeRows, defaultContentVisibility, type Kind } from './contentKinds'
import { mergeRows, strip } from './overrides'
import { sortSocialPlatforms } from './socialOrder'
import { contentIsSlim, remoteRows } from './remote'
import { guideUrl } from './browsing'
import { sentenceCase } from './sentenceCase'
import { rankTopics } from './topicPopularity'
import articlePlaceholder from '../assets/placeholder-article.webp'
import episodePlaceholder from '../assets/placeholder-episode.webp'

export type Any = Record<string, any>

export const SITE = 'https://www.biohackers.world/hub'
export const BRAND_URL = 'https://www.biohackers.world'
export const ACADEMY_URL = 'https://academy.biohackers.world/'
export const TICKETS_URL = 'https://luma.com/event/evt-LApwCxBD0kyGLyd'

export const KIND_LABEL: Record<string, string> = {
  molecule: 'Supplement', compound: 'Compound', biomarker: 'Biomarker', protocol: 'Protocol', concept: 'Concept',
  device: 'Device', diagnostic: 'Diagnostic', environmental: 'Environmental',
  howto: 'How To', faq: 'FAQ', topic: 'Topic',
}

// Topics withdrawn from the Hub (data keeps their tags; the app drops them).
const RETIRED = new Set<string>()

// ---- load & normalise -----------------------------------------------------
const clone = <T,>(x: T): T => JSON.parse(JSON.stringify(x))

// Admin edits (Lovable Cloud) merged over the built-in JSON.
const live = (kind: Kind): Any[] => mergeRows(KINDS[kind].base(), upgradeRows(kind, remoteRows(kind)), KINDS[kind].key, false, defaultContentVisibility(kind)).map(strip)
const byDateDesc = (a: Any, b: Any) => (a['date'] < b['date'] ? 1 : a['date'] > b['date'] ? -1 : 0)

// Every list and lookup below keeps its identity for the life of the page and is
// refilled in place by rebuildContent(), so newly published content reaches the
// open page without a reload (see liveContent.ts).
export const topics: Any[] = []
export const entities: Any[] = []
export const articles: Any[] = []
export const episodes: Any[] = []
export const problems: Any[] = []
export const reports: Any[] = []
export const howtos: Any[] = []
export const faqs: Any[] = []
export const social: Any[] = []
export const events: Any[] = []
export const hackers: Any[] = []
export const E: Record<string, Any> = {}
export const T: Record<string, Any> = {}
export const A: Record<string, Any> = {}
export const EP: Record<string, Any> = {}
export const PR: Record<string, Any> = {}
export const H: Record<string, Any> = {}
export const PILLARS: [string, string][] = []
export const FRONT_PILLARS: [string, string][] = []
export const SUB_TOPICS: [string, string][] = []
const fill = <X,>(target: X[], items: X[]) => { target.length = 0; for (const item of items) target.push(item) }
const refill = (target: Record<string, Any>, items: Record<string, Any>) => { for (const k of Object.keys(target)) delete target[k]; Object.assign(target, items) }

let builtSlim = false
/** True while the lists were built from the light copy (contentWeight.ts). */
export const listsAreSlim = () => builtSlim

/** Builds every list from the built-in content plus the live content loaded so far. */
export function rebuildContent() {
  builtSlim = contentIsSlim()
  fill(topics, live('topic').filter((t: Any) => !RETIRED.has(t['slug'])))
  fill(entities, live('entity'))
  // An entry added in Admin without a "Last updated" date takes the day it was saved, so date lines never break.
  {
    const saved = new Map(remoteRows('entity').map((r: Any) => [r['slug'], String(r['updated_at'] || '').slice(0, 10)]))
    for (const e of entities) if (!e['updated']) e['updated'] = saved.get(e['slug']) || ''
  }
  fill(articles, live('article').sort(byDateDesc))
  fill(topics, rankTopics(topics as (Any & { slug: string })[], articles as (Any & { slug: string })[]))
  fill(episodes, live('episode').sort(byDateDesc))
  // Every card needs artwork: fall back to the first body image, then a shared placeholder.
  for (const a of articles) if (!a['image']) a['image'] = (a['detail']?.blocks || []).find((b: Any) => b?.['t'] === 'img' && b['src'])?.src || articlePlaceholder
  for (const p of episodes) if (!p['image']) p['image'] = episodePlaceholder
  fill(problems, sortSocialPlatforms(live('problem'), remoteRows('problem')))
  fill(reports, live('report').sort(byDateDesc))
  fill(howtos, live('howto'))
  for (const list of [articles, episodes, reports, howtos]) for (const x of list) x['title'] = sentenceCase(x['title'] || '')
  fill(faqs, live('faq'))
  fill(social, sortSocialPlatforms(live('social'), remoteRows('social')))
  fill(events, live('event'))
  // biohackers: speaker roster + famous figures (famous only when slug is new)
  fill(hackers, live('biohacker'))
  {
    for (const b of hackers) {
      b['title'] ??= b['known'] ?? ''
      b['known'] ??= b['title']
      b['bio'] ??= []
      b['summary'] ??= b['known']
      b['social'] ??= {}
      b['speaker'] ??= false
      b['organizations'] ??= []
      b['events'] ??= []
      b['focus'] ??= []
      b['topics'] ??= []
      b['highlights'] ??= []
    }
    const sortKey = (b: Any) => (b['name'] || '').toLowerCase().replace(/^(dr|prof)\.?\s+/, '')
    hackers.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  }

  // strip retired topics from every record's tags
  for (const rec of [...entities, ...articles, ...episodes, ...problems, ...reports, ...howtos, ...hackers])
    if (rec['topics']) rec['topics'] = rec['topics'].filter((t: string) => !RETIRED.has(t))

  // ---- lookup maps ----------------------------------------------------------
  refill(E, Object.fromEntries(entities.map((e) => [e['slug'], e])))
  refill(T, Object.fromEntries(topics.map((t) => [t['slug'], t])))
  refill(A, Object.fromEntries(articles.map((a) => [a['slug'], a])))
  refill(EP, Object.fromEntries(episodes.map((p) => [p['slug'], p])))
  refill(PR, Object.fromEntries(problems.map((p) => [p['slug'], p])))
  refill(H, Object.fromEntries(hackers.map((b) => [b['slug'], b])))

  // ---- relationship resolution (mirrors build.py) ---------------------------
  for (const e of entities) {
    e['related'] ??= []
    e['measuredBy'] ??= []
    e['_related'] = new Set<string>(e['related'].filter((s: string) => s in E))
    e['_measuredBy'] = new Set<string>(e['measuredBy'].filter((s: string) => s in E))
    e['_measures'] = new Set<string>()
    e['_articles'] = []
    e['_episodes'] = []
    e['_reports'] = []
    e['_howtos'] = []
    e['_problems'] = []
  }
  for (const e of entities) {
    for (const s of Array.from(e['_related'])) E[s as string]?.['_related'].add(e['slug'])
    for (const s of Array.from(e['_measuredBy'])) E[s as string]?.['_measures'].add(e['slug'])
  }
  for (const a of articles) {
    a['entities'] = (a['entities'] || []).filter((s: string) => s in E)
    for (const s of a['entities']) E[s]?.['_articles'].push(a['slug'])
  }
  for (const p of episodes) {
    p['entities'] = (p['entities'] || []).filter((s: string) => s in E)
    for (const s of p['entities']) E[s]?.['_episodes'].push(p['slug'])
  }
  for (const r of reports) {
    r['entities'] = (r['entities'] || []).filter((x: string) => x in E)
    for (const x of r['entities']) E[x]?.['_reports'].push(r['slug'])
  }
  for (const h of howtos) {
    h['entities'] = (h['entities'] || []).filter((x: string) => x in E)
    for (const x of h['entities']) E[x]?.['_howtos'].push(h['slug'])
  }
  for (const t of topics) {
    t['_entities'] = entities.filter((e) => (e['topics'] || []).includes(t['slug']) || (t['beginnerPath'] || []).includes(e['slug'])).map((e) => e['slug'])
    t['_articles'] = articles.filter((a) => (a['topics'] || []).includes(t['slug'])).map((a) => a['slug'])
    t['_episodes'] = episodes.filter((p) => (p['topics'] || []).includes(t['slug'])).map((p) => p['slug'])
    t['_count'] = t['_entities'].length + t['_articles'].length + t['_episodes'].length
    t['_problems'] = []
  }
  for (const pr of problems) {
    pr['_all'] = []
    for (const key of ['measure', 'protocols', 'molecules', 'concepts']) {
      pr[key] = (pr[key] || []).filter((s: string) => s in E)
      for (const s of pr[key]) {
        if (!pr['_all'].includes(s)) pr['_all'].push(s)
        if (!E[s]?.['_problems'].includes(pr['slug'])) E[s]?.['_problems'].push(pr['slug'])
      }
    }
    pr['topics'] = (pr['topics'] || []).filter((s: string) => s in T)
    for (const s of pr['topics']) T[s]?.['_problems'].push(pr['slug'])
    const pt = new Set(pr['topics'])
    pr['_articles'] = articles.filter((a) => (a['topics'] || []).some((x: string) => pt.has(x))).slice(0, 3).map((a) => a['slug'])
    pr['_episodes'] = episodes.filter((p) => (p['topics'] || []).some((x: string) => pt.has(x))).slice(0, 3).map((p) => p['slug'])
  }
  const pillarSlugs = [
    'longevity', 'sleep', 'nutrition', 'performance', 'recovery', 'tracking',
    'hormones', 'cognition', 'metabolic-health', 'skincare',
    'peptides', 'meditation', 'fitness', 'mitochondria', 'genetics',
    'aesthetics', 'supplements', 'fasting',
    'inflammation', 'nootropics',
  ] as string[]
  fill(PILLARS, topics.filter(t => pillarSlugs.includes(t['slug'])).map(t => [t['slug'], t['name']] as [string, string]))
  fill(FRONT_PILLARS, PILLARS.filter(([s]) => s !== 'metabolic-health'))
  fill(SUB_TOPICS, FRONT_PILLARS.map(([s, l]) => [`/topics/${s}`, l] as [string, string]))
}
rebuildContent()

export const instagram: Any = clone(instagramRaw)
const instagramArtwork: Record<string, string> = {
  DhlWpi3FsEV: instagramDecember30.url,
  Dhf5CN_lt0u: instagramDecember28.url,
  DhbW6kYE2Tq: instagramDecember26.url,
  DhYc5fiEwXL: instagramDecember25.url,
  DhTiMmMEjKu: instagramDecember23Tree.url,
  DhTZcn2khfv: instagramDecember23Nutmeg.url,
  DhOF6J6CLPh: instagramDecember21.url,
  DhLwm7wkpSu: instagramDecember20.url,
  DhGY04HkbzM: instagramDecember18.url,
  DhEJD5rE2aE: instagramDecember17.url,
  DhBsD6ECK0F: instagramDecember16.url,
  Dg8Q_R_E7lz: instagramDecember14.url,
  Dg6HrWIESgI: instagramDecember13.url,
  Dg3aksmEqpu: instagramDecember12.url,
  Dg0SWOKiObq: instagramDecember11.url,
  DgxqMxniK5Y: instagramDecember10.url,
  DgvCgtHCP6O: instagramDecember9.url,
  DgsZhZqCBOk: instagramDecember8.url,
  DgqFivtCGUM: instagramDecember7.url,
  DglCf1tCFBS: instagramDecember5.url,
  DgiRuZJlS1k: instagramDecember4.url,
  Df2gaaijdij: instagramEarlierBedtime.url,
  peptides: instagramPeptides.url,
  Dfnqi_XjTgW: instagramNovember11.url,
  DflFz4MjWeH: instagramNovember10.url,
  DfihBiqDfu5: instagramNovember9.url,
}
for (const post of instagram['posts']) {
  post.image = instagramArtwork[post.image] || '/' + post.image
  if (post.second_image === 'peptides-slide-two') post.second_image = instagramPeptidesSlideTwo.url
}


// ---- navigation -----------------------------------------------------------
export const PRODUCT_NAV: [string, string][] = [
  ['Events', BRAND_URL + '/events'], ['Academy', ACADEMY_URL],
  ['Biohack Store', BRAND_URL + '/shop'], ['Biohacking Hub', '/'],
  ['Community', BRAND_URL + '/community'], ['About Us', BRAND_URL + '/about-us'],
]
export const SUB_CHANNELS: [string, string][] = [
  ['/', 'Hub'], ['/blog', 'Blog'], ['/podcast', 'Podcast'], ['/knowledge-base', 'Insights'],
  ['/biohackers', 'Biohackers'],
]

// ---- helpers --------------------------------------------------------------
export const clip = (s: string, n: number) => {
  s = (s || '').replace(/\s+/g, ' ').trim()
  return s.length <= n ? s : s.slice(0, n).replace(/\s+\S*$/, '') + '…'
}
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const pretty = (iso?: string | null) => {
  const [y, m = '', d = ''] = String(iso || '').slice(0, 10).split('-')
  if (!y || !MONTHS[+m - 1] || !+d) return ''
  return `${MONTHS[+m - 1]} ${+d}, ${y}`
}
export const firstName = (name: string) => name.replace(/^(Dr|Prof)\.?\s+/, '').split(' ')[0]
export const personSortKey = (b: Any) => (b['name'] || '').toLowerCase().replace(/^(dr|prof)\.?\s+/, '')

// unified feed item (newest first), as build.py's feed()
export type FeedItem = Any

/** Label over an episode: "Podcast · S2 · Ep. 3" (season left out when unknown). */
export function episodeKick(p: { season?: number | string; number?: number | string }) {
  return ['Podcast', p.season ? `S${p.season}` : '', p.number ? `Ep. ${p.number}` : ''].filter(Boolean).join(' · ')
}
export function feed(): FeedItem[] {
  const items: FeedItem[] = []
  for (const a of articles) items.push({ k: 'article', kick: '', t: a['title'], d: a['excerpt'], u: `/articles/${a['slug']}`, date: a['date'], topics: a['topics'], meta: `${a['readTime']} min read`, mark: a['title'].slice(0, 2), img: a['image'] || '' })
  for (const p of episodes) items.push({ k: 'episode', kick: episodeKick(p), season: p['season'], number: p['number'], t: p['title'], d: p['description'], u: `/podcast/${p['slug']}`, date: p['date'], topics: p['topics'], meta: `${p['guest']} · ${p['duration']}`, guest: p['guest'], duration: p['duration'], mark: 'EP', img: p['image'] || '', audio: p['audio'] || '', listen: p['listenUrl'] || '' })
  for (const r of reports) items.push({ k: 'report', kick: r['kind'], t: r['title'], d: r['excerpt'], u: `/reports#${r['slug']}`, date: r['date'], topics: r['topics'] || [], meta: 'Report', mark: r['stats']?.[0]?.v || 'Report' })
  for (const h of howtos) items.push({ k: 'howto', kick: 'How-to', t: h['title'], d: h['excerpt'], u: guideUrl(h['slug']), slug: h['slug'], image: h['image'], entities: h['entities'], date: h['date'], topics: h['topics'], meta: `${h['steps']} steps · ${h['time']}`, mark: String(h['steps']) })
  for (const e of entities) items.push({ k: 'entity', kick: KIND_LABEL[e['type']], t: e['name'], d: e['summary'], u: `/knowledge/${e['slug']}`, slug: e['slug'], image: e['image'], entities: e['entities'], date: e['updated'], topics: e['topics'], mark: e['name'].slice(0, 2) })
  items.sort((a, b) => (a['date'] < b['date'] ? 1 : a['date'] > b['date'] ? -1 : 0))
  return items
}

export const instagramTop = (n = 4) =>
  [...instagram['posts']].sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, n)
