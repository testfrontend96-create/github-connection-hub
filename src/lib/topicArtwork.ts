import cognition from '../assets/topics/cognition-matched.webp.asset.json'
import sleep from '../assets/topics/sleep-matched.webp.asset.json'
import longevity from '../assets/topics/longevity-matched.webp.asset.json'
import recovery from '../assets/topics/recovery-matched.webp.asset.json'
import metabolic from '../assets/topics/metabolic-health-matched.webp.asset.json'
import nutrition from '../assets/topics/nutrition-matched.webp.asset.json'
import skincare from '../assets/topics/skincare-matched.webp.asset.json'

const artwork: Record<string, { url: string; alt: string }> = {
  cognition: { url: cognition.url, alt: 'Human brain with fine neural connections' },
  sleep: { url: sleep.url, alt: 'Crescent moon above clouds with flowing deep-sleep waves' },
  longevity: { url: longevity.url, alt: 'DNA helix inside an hourglass with glowing healthy cells' },
  recovery: { url: recovery.url, alt: 'Zone 2 training and physical activity' },
  'metabolic-health': { url: metabolic.url, alt: 'Muscle fiber cutaway showing mitochondria and cellular energy pathways' },
  nutrition: { url: nutrition.url, alt: 'Salmon, avocado, greens, berries, nuts and egg above a separate group of capsules, softgels and tablets' },
  skincare: { url: skincare.url, alt: 'Woman applying a clear serum droplet to naturally healthy skin' },
}

// Apply defaults before merging saved edits, so an explicit removal stays removed.
export function withTopicArtwork<T extends { slug: string; image?: string; imageAlt?: string }>(topic: T) {
  const picture = artwork[topic.slug]
  return { ...topic, image: topic.image ?? picture?.url, imageAlt: topic.imageAlt ?? picture?.alt }
}