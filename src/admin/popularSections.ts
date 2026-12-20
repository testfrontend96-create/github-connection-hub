/** Each popularity list follows only the hero cards that use its content type. */
export function popularSections(features: readonly { slot: string; mode: string }[]) {
  return {
    article: features.some(f => (f.slot === 'lead' || f.slot === 'blog') && f.mode === 'popular'),
    episode: features.some(f => f.slot === 'podcast' && f.mode === 'popular'),
  }
}
