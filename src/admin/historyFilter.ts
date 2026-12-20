export const HISTORY_SECTIONS = [
  ['', 'All'],
  ['hub', 'Hub'],
  ['blog', 'Blog'],
  ['podcast', 'Podcast'],
  ['insights', 'Insights'],
  ['biohackers', 'Biohackers'],
] as const

export type HistorySection = typeof HISTORY_SECTIONS[number][0]

const SECTION_KINDS: Record<Exclude<HistorySection, ''>, string[]> = {
  hub: ['home', 'instagram', 'social', 'problem'],
  blog: ['article'],
  podcast: ['episode'],
  insights: ['entity', 'topic', 'howto', 'faq'],
  biohackers: ['biohacker'],
}

export function parseHistorySection(value: string | null): HistorySection {
  return HISTORY_SECTIONS.some(([key]) => key === value) ? value as HistorySection : ''
}

export function matchesHistorySection(kind: string, section: HistorySection): boolean {
  return !section || SECTION_KINDS[section].includes(kind)
}
