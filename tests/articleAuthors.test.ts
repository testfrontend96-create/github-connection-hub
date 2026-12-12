import { expect, it } from 'bun:test'
import { readdir } from 'node:fs/promises'
import authors from '../src/data/article-authors.json'
import portrait from '../src/assets/articles/hormone-optimization/irene-kist.webp.asset.json'

const reassigned = [
  "10-mental-clarity-tips",
  "10-reasons-why-you-should-attend-a-biohacking-event",
  "13-best-sleep-gadgets",
  "30-day-post-conference-action-plan-for-health-optimization",
  "5-biohacks-to-trigger-autophagy",
  "a-complete-guide-to-the-biohacking-diet-with-examples",
  "all-conference-session-formats-and-event-activities",
  "attending-a-biohacking-conference-solo-or-with-friends",
  "avoiding-food-toxins",
  "best-biohacking-fitness-trackers",
  "best-biohacking-implants",
  "best-biohacking-supplements",
  "best-color-noise-for-sleep",
  "best-gifts-for-mothers-day",
  "best-peptides-for-energy",
  "best-peptides-for-sleep",
  "biohack-meditation",
  "biohackers-evening-routine",
  "biohackers-guide-to-yoga",
  "biohackers-travel-bag",
  "biohackers-world-conference-expo-heads-to-los-angeles",
  "biohackers-world-conference-expo-ignites-chicago-with-first-ever-wellness-event-of-its-kind",
  "biohackers-world-conference-expo-in-miami-2025-recap-and-highlights",
  "biohackers-world-in-austin-2024-recap-and-highlights",
  "biohacking-acupuncture",
  "biohacking-and-protein",
  "biohacking-breakfast-ideas",
  "biohacking-coffee",
  "biohacking-cryotherapy",
  "biohacking-events-how-to-choose-the-right-one",
  "biohacking-for-beginners",
  "biohacking-for-posture",
  "biohacking-for-stress-management-what-about-mental-health",
  "biohacking-for-weight-loss",
  "biohacking-for-women",
  "biohacking-guide-to-mindful-eating",
  "biohacking-meditation",
  "biohacking-methods-for-better-focus",
  "biohacking-recovery-techniques",
  "biohacking-secrets-for-hair",
  "biohacking-skincare",
  "biohacking-sleep",
  "biohacking-with-purple-light-therapy",
  "biohacking-with-yellow-light-therapy",
  "biohacking-your-circadian-rhythm",
  "biohacks-for-entrepreneurs",
  "biohacks-for-happiness-hormones",
  "black-friday-deals-to-supercharge-your-mind-body-and-future",
  "body-vibration-therapy-for-biohackers",
  "books-about-biohacking",
  "boost-your-health-power-at-the-biohackers-world-conference-expo-in-miami-florida",
  "botanical-biohacking",
  "breathwork-biohacking",
  "cagrisema-in-biohacking-for-weight-loss",
  "cholesterol-and-high-fat-diet",
  "cold-water-therapy",
  "collagen-and-collagen-peptides-for-skin",
  "conference-or-course-how-to-learn-biohacking-better",
  "electrical-muscle-stimulation",
  "elimination-diet-guide",
  "emotional-resilience-with-neuro-emotional-technique-insights-from-the-biohackers-world-conference",
  "exploring-the-science-of-biological-aging-insights-from-trudiagnostic-ceo-matt-dawson",
  "face-massage",
  "first-time-attendee-guide-how-to-get-the-most-out-and-enjoy-the-conference",
  "fitness-and-biohacking",
  "full-body-stretching-exersices",
  "gene-therapy-cell-therapy-and-crispr",
  "gifts-for-biohackers",
  "glp-2-vs-glp-3-in-biohacking",
  "green-light-therapy",
  "grounding-biohacking-practice",
  "heat-therapy-with-saunas",
  "height-biohacking-techniques-nutrition-exercises",
  "home-workout-equipment",
  "how-biohacking-can-reverse-aging",
  "how-quantum-energy-impacts-health-and-wellbeing",
  "how-quantum-technology-is-shaping-the-future-of-wellness-and-sports-performance",
  "how-to-approach-exhibitors-at-a-biohacking-expo",
  "how-to-ask-insightful-questions-at-a-biohacking-conference",
  "how-to-biohack-brain-health",
  "how-to-get-through-afternoon-slump",
  "how-to-memorize-fast-and-remember-more",
  "how-to-network-at-biohacking-conferences",
  "how-to-raise-your-immune-system",
  "how-to-recover-from-lack-of-sleep",
  "how-to-stay-healthy-at-a-desk-job",
  "how-to-stay-motivated",
  "how-to-strengthen-muscle-growth-using-biohacking-methods",
  "how-to-use-metformin-for-biohacking",
  "increase-testosterone-levels",
  "intermittent-fasting",
  "love-biohacking-how-science-can-strengthen-your-relationship",
  "metcon-workouts",
  "morning-routine-biohacks",
  "nootropics-in-biohacking-definition-examples-and-benefits",
  "pemf-therapy-for-biohacking",
  "peptide-combos-for-biohacking",
  "practical-guide-to-organic-food",
  "precision-nutrition-in-biohacking",
  "present-ideas-on-valentines-day",
  "proven-biohacks-for-energy",
  "red-light-therapy-biohacking-methods-for-health-benefits",
  "red-light-therapy-mask",
  "red-light-therapy-panels",
  "simple-daily-habits-for-biohacking-beauty",
  "sober-curious-biohacking",
  "the-biohackers-guide-to-sustainable-nutrition",
  "the-power-of-pulsed-electromagnetic-fields-insights-from-dr-william-pawluk",
  "the-rise-of-personalized-health-tracking-insights-from-biohackers-world-conference",
  "top-12-mistakes-attendees-make-at-biohacking-conferences",
  "top-13-biohacking-companies-transforming-the-industry",
  "top-biohacking-apps-for-health-sleep-brain-food-and-body",
  "top-biohacking-devices-for-true-biohackers",
  "top-biohacking-health-devices-to-grab-this-black-friday",
  "top-hot-springs-in-the-us",
  "top-peptides-for-hair-growth",
  "top-rated-dna-tests",
  "top-studied-peptides-for-biohackers",
  "top-wellness-retreats-in-the-us",
  "unlocking-greatness-through-biohacking-a-journey-into-biochemistry",
  "unlocking-ownership-of-health",
  "veganism-in-the-biohacking-toolkit-explaining-the-basis",
  "virtual-or-physical-biohacking-conference",
  "what-are-electrolytes",
  "what-is-biohacking",
  "what-is-ewot",
  "what-is-jet-lag-and-how-to-avoid-symptoms",
  "what-to-track-in-biohacking"
]

it('credits every former Olia Chernova article to Irene Kist with her portrait', async () => {
  expect(reassigned.length).toBe(128)
  for (const slug of reassigned) {
    const catalog = (authors as Record<string, { name: string; image: string | null }>)[slug]
    const detail = await Bun.file(`src/data/article-details/${slug}.json`).json()
    expect(catalog.name).toBe('Irene Kist')
    expect(catalog.image).toBe(portrait.url)
    expect(detail.author.name).toBe('Irene Kist')
    expect(detail.author.image).toBe(portrait.url)
  }
  expect(Object.values(authors).some(author => author.name === 'Olia Chernova')).toBe(false)
})

it('uses the current Writer title for every Irene Kist article, including older bylines', async () => {
  const files = await readdir('src/data/article-details')
  let checked = 0
  for (const file of files.filter(file => file.endsWith('.json'))) {
    const detail = await Bun.file(`src/data/article-details/${file}`).json()
    if (detail.author?.name !== 'Irene Kist') continue
    expect(detail.author.role).toBe('Writer at Biohackers World')
    checked++
  }
  expect(checked).toBeGreaterThan(128)
})
