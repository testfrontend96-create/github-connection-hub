type Story = { u?: string }

// Keep the owner's lead choice local to its homepage Topic section.
export function prioritizeTopicStories<T extends Story>(stories: T[], topic: string): T[] {
  if (topic !== 'longevity') return stories
  const lead = stories.find(story => story.u === '/articles/biological-age-tests')
  return lead ? [lead, ...stories.filter(story => story !== lead)] : stories
}