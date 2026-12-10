import cognition from '../assets/topics/cognition.webp.asset.json'
import sleep from '../assets/knowledge/sleep-hygiene-protocol.asset.json'
import longevity from '../assets/knowledge/biological-age.asset.json'
import recovery from '../assets/knowledge/zone-2-training.asset.json'
import metabolic from '../assets/knowledge/continuous-glucose-monitoring.asset.json'
import nutrition from '../assets/knowledge/protein-intake.asset.json'
import skincare from '../assets/knowledge/red-light-therapy.asset.json'

const artwork: Record<string, { url: string; alt: string }> = {
  cognition: { url: cognition.url, alt: 'Human brain with fine neural connections' },
  sleep: { url: sleep.url, alt: 'Sleep hygiene and nighttime recovery' },
  longevity: { url: longevity.url, alt: 'Biological aging illustration' },
  recovery: { url: recovery.url, alt: 'Zone 2 training and physical activity' },
  'metabolic-health': { url: metabolic.url, alt: 'Continuous glucose monitoring' },
  nutrition: { url: nutrition.url, alt: 'Protein intake and nutrition' },
  skincare: { url: skincare.url, alt: 'Red light therapy' },
}

// Apply defaults before merging saved edits, so an explicit removal stays removed.
export function withTopicArtwork<T extends { slug: string; image?: string; imageAlt?: string }>(topic: T) {
  const picture = artwork[topic.slug]
  return { ...topic, image: topic.image ?? picture?.url, imageAlt: topic.imageAlt ?? picture?.alt }
}