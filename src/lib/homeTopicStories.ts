type Story = { u?: string }

// Keep the owner's lead choice local to its homepage Topic section.
export function prioritizeTopicStories<T extends Story>(stories: T[], topic: string): T[] {
  if (topic !== 'longevity') return stories
  const lead = stories.find(story => story.u === '/articles/biological-age-tests')
  return lead ? [lead, ...stories.filter(story => story !== lead)] : stories
}

// Keep the existing priority order, skipping a type once it has two entries.
export function selectTopicStories<T extends Story & { k?: string }>(stories: T[], topic: string): T[] {
  const counts = new Map<string, number>()
  const selected: T[] = []
  for (const story of prioritizeTopicStories(stories, topic)) {
    const kind = story.k || 'entity'
    const count = counts.get(kind) || 0
    if (count >= 2) continue
    selected.push(story)
    counts.set(kind, count + 1)
    if (selected.length === 4) break
  }
  return selected
}