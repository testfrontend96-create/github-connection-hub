import cognition from '../assets/topics/cognition-matched.webp.asset.json'
import sleep from '../assets/topics/sleep-matched.webp.asset.json'
import longevity from '../assets/topics/longevity-matched.webp.asset.json'
import recovery from '../assets/topics/recovery-new.webp.asset.json'
import performance from '../assets/topics/performance-new.webp.asset.json'
import tracking from '../assets/topics/tracking-new.webp.asset.json'
import hormones from '../assets/topics/hormones-new.webp.asset.json'
import metabolic from '../assets/topics/metabolic-health-matched.webp.asset.json'
import nutrition from '../assets/topics/nutrition-matched.webp.asset.json'
import skincare from '../assets/topics/skincare-matched.webp.asset.json'
import peptides from '../assets/knowledge/webp/peptides.asset.json'
import meditation from '../assets/knowledge/webp/meditation.asset.json'
import mitochondria from '../assets/knowledge/webp/mitochondria.asset.json'
import genetics from '../assets/knowledge/webp/genetic-testing.asset.json'
import fasting from '../assets/knowledge/webp/intermittent-fasting.asset.json'
import inflammation from '../assets/knowledge/webp/hs-crp.asset.json'
import nootropics from '../assets/knowledge/webp/nootropics.asset.json'

const artwork: Record<string, { url: string; alt: string }> = {
  cognition: { url: cognition.url, alt: 'Human brain with fine neural connections' },
  sleep: { url: sleep.url, alt: 'Crescent moon above clouds with flowing deep-sleep waves' },
  longevity: { url: longevity.url, alt: 'DNA helix inside an hourglass with glowing healthy cells' },
  recovery: { url: recovery.url, alt: 'Recovery mat, water bottle and folded towel' },
  performance: { url: performance.url, alt: 'Dumbbell beside a muscle fiber cutaway' },
  tracking: { url: tracking.url, alt: 'Health tracking watch and wearable glucose sensor' },
  hormones: { url: hormones.url, alt: 'Human silhouette highlighting endocrine glands' },
  'metabolic-health': { url: metabolic.url, alt: 'Muscle fiber cutaway showing mitochondria and cellular energy pathways' },
  nutrition: { url: nutrition.url, alt: 'Salmon, avocado, greens, berries, nuts and egg above a separate group of capsules, softgels and tablets' },
  skincare: { url: skincare.url, alt: 'Woman applying a clear serum droplet to naturally healthy skin' },
  peptides: { url: peptides.url, alt: 'Peptides illustration' },
  meditation: { url: meditation.url, alt: 'Meditation illustration' },
  fitness: { url: performance.url, alt: 'Dumbbell beside a muscle fiber cutaway' },
  mitochondria: { url: mitochondria.url, alt: 'Mitochondria illustration' },
  genetics: { url: genetics.url, alt: 'Genetic testing illustration' },
  aesthetics: { url: skincare.url, alt: 'Woman applying a clear serum droplet to naturally healthy skin' },
  supplements: { url: nutrition.url, alt: 'Foods alongside capsules, softgels and tablets' },
  fasting: { url: fasting.url, alt: 'Intermittent fasting illustration' },
  inflammation: { url: inflammation.url, alt: 'Inflammation marker illustration' },
  nootropics: { url: nootropics.url, alt: 'Nootropics illustration' },
}

// Apply defaults before merging saved edits, so an explicit removal stays removed.
export function withTopicArtwork<T extends { slug: string; image?: string; imageAlt?: string }>(topic: T) {
  const picture = artwork[topic.slug]
  return { ...topic, image: topic.image ?? picture?.url, imageAlt: topic.imageAlt ?? picture?.alt }
}