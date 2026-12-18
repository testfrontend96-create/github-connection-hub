type Story = { u?: string }

export const HOME_TOPIC_SECTIONS: [string, string][] = [
  ['peptides', 'Peptides'],
  ['longevity', 'Longevity'],
  ['sleep', 'Sleep'],
  ['cognition', 'Mind'],
  ['supplements', 'Supplements'],
]

// Keep the owner's lead choice local to its homepage Topic section.
export function prioritizeTopicStories<T extends Story>(stories: T[], topic: string): T[] {
  if (topic !== 'longevity') return stories
  const lead = stories.find(story => story.u === '/articles/biological-age-tests')
  return lead ? [lead, ...stories.filter(story => story !== lead)] : stories
}

// Keep two per format, but only one per labeled Insights type.
export function selectTopicStories<T extends Story & { k?: string; kick?: string }>(stories: T[], topic: string): T[] {
  const counts = new Map<string, number>()
  const insightTypes = new Set<string>()
  const selected: T[] = []
  for (const story of prioritizeTopicStories(stories, topic)) {
    const kind = story.k || 'entity'
    const insightType = kind === 'howto' ? 'howto' : kind === 'entity' ? `entity:${story.kick || 'entry'}` : undefined
    const count = counts.get(kind) || 0
    if (count >= 2 || (insightType && insightTypes.has(insightType))) continue
    selected.push(story)
    if (insightType) insightTypes.add(insightType)
    counts.set(kind, count + 1)
    if (selected.length === 4) break
  }
  return selected
}