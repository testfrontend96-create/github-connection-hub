export const START_HERE_DEFAULTS = {
  title: 'What are you interested in?',
  body: '',
}
export type StartHere = { title: string; body: string; chips: string[] }
export type SocialHeroSelection = { mode: 'latest' | 'popular' | 'pinned'; postId?: string }
export type HeroLayout = { headingOnly: boolean }
export function heroLayoutValue(value?: Partial<HeroLayout>): HeroLayout {
  return { headingOnly: value?.headingOnly === true }
}
export function resolveSocialHero<T extends { id: string; timestamp: string; image?: string; alt?: string; permalink?: string }>(posts: T[], selection?: SocialHeroSelection, popularity: readonly string[] = []): T | undefined {
  return (selection?.mode === 'pinned' ? posts.find(post => post.id === selection.postId)
    : selection?.mode === 'popular' ? popularity.map(id => posts.find(post => post.id === id)).find(Boolean) : undefined)
    || [...posts].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0]
}
export function startHereValue(value: Partial<StartHere> | undefined, problemSlugs: string[]): StartHere {
  const selected = value?.chips ?? problemSlugs
  const chips = [...problemSlugs.filter(slug => selected.includes(slug)), ...selected.filter(slug => !problemSlugs.includes(slug))]
  return { ...START_HERE_DEFAULTS, ...value, chips }
}
export function resolveHero(features: any[], lists: Record<string, any[]>, popularity: Record<string, string[]>) {
  const used = new Set<string>()
  const result: Record<string, any> = {}
  for (const [slot, fallback] of [['lead', 'article'], ['blog', 'article'], ['podcast', 'episode']] as [string, string][]) {
    const f = features.find(x => x.slot === slot)
    const kind = f?.mode === 'pinned' && ['article', 'episode'].includes(f.item_kind) ? f.item_kind : fallback
    const list = lists[kind] || []
    const wanted = f?.mode === 'pinned' ? [f.item_slug] : f?.mode === 'popular' ? popularity[kind] || [] : []
    const item = wanted.map(slug => list.find(x => (x._slug || x.slug) === slug)).find(Boolean)
      || list.find(x => !used.has(kind + ':' + (x._slug || x.slug)))
    if (item) { used.add(kind + ':' + (item._slug || item.slug)); result[slot] = item }
  }
  return result
}