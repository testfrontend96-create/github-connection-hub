// Podcast tag suggestions from the episode's own title, description and takeaways.
// The browser pass uses keywords; the editor-only AI pass adds semantic judgment.
import { scanMentions, type ScanArticle, type ScanEntry } from './mentionScan'

export type ScanEpisode = { title?: string; description?: string; takeaways?: string[] }
export type ScanTopic = { slug: string; name?: string; question?: string; summary?: string; tagline?: string }

export const MIN_EPISODE_SCAN_WORDS = 20
const DRIFT_WORDS = 20
const DRIFT_SHARE = 0.2

const normalize = (text: string) => (text || '').toLowerCase().replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/[^a-z0-9]+/g, ' ').trim()
const pad = (value: string) => ` ${value} `
const pattern = (term: string) => new RegExp(`(?<= )${term.length > 4 && term.endsWith('s') ? term.slice(0, -1) : term}s?(?= )`, 'g')
const count = (text: string, term: string) => term ? (pad(text).match(pattern(term)) || []).length : 0

// Specific words and phrases that make a topic likely even when its name is absent.
const TOPIC_KEYWORDS: Record<string, string[]> = {
  sleep: ['insomnia', 'sleep quality', 'sleep duration', 'circadian rhythm', 'deep sleep', 'rem sleep', 'sleep apnea', 'melatonin', 'bedtime', 'wake up'],
  longevity: ['aging', 'ageing', 'biological age', 'lifespan', 'healthspan', 'senescence', 'autophagy', 'rapamycin', 'nad', 'senolytics'],
  recovery: ['rest and repair', 'hrv', 'sauna', 'cold plunge', 'cold exposure', 'muscle soreness', 'overtraining', 'readiness', 'adaptation'],
  cognition: ['focus', 'memory', 'mental clarity', 'brain fog', 'cognitive', 'attention', 'brain energy', 'neuroinflammation'],
  'metabolic-health': ['metabolism', 'metabolic', 'blood sugar', 'glucose', 'insulin resistance', 'fasting insulin', 'triglycerides', 'apob'],
  nutrition: ['diet', 'dietary', 'protein', 'micronutrient', 'healthy eating', 'mediterranean diet', 'food first'],
  skincare: ['skin', 'skincare', 'acne', 'eczema', 'psoriasis', 'retinoid', 'sun protection', 'collagen'],
  performance: ['strength', 'endurance', 'vo2 max', 'exercise capacity', 'training performance', 'power output'],
  tracking: ['wearable', 'oura', 'whoop', 'biomarker', 'lab tests', 'health metrics', 'continuous glucose monitor', 'measurement'],
  hormones: ['hormone', 'hormonal', 'testosterone', 'estrogen', 'progesterone', 'thyroid', 'cortisol', 'menopause'],
  peptides: ['peptide', 'bpc 157', 'tb 500', 'ipamorelin', 'cjc 1295', 'growth hormone secretagogue'],
  meditation: ['mindfulness', 'breathwork', 'meditate', 'attention training', 'guided practice', 'awareness'],
  fitness: ['exercise', 'strength training', 'resistance training', 'aerobic', 'mobility', 'workout', 'physical activity'],
  mitochondria: ['mitochondria', 'mitochondrial', 'cellular energy', 'atp production', 'oxidative stress', 'bioenergetics'],
  genetics: ['genetic', 'genetics', 'dna', 'gene variants', 'genome', 'epigenetic', 'apoe', 'mthfr'],
  aesthetics: ['hair loss', 'hair growth', 'appearance', 'skin and hair', 'wrinkles', 'scalp'],
  supplements: ['supplement', 'supplements', 'vitamin', 'mineral', 'nutrient', 'dosage', 'supplement stack'],
  fasting: ['intermittent fasting', 'time restricted eating', 'eating window', 'fasted', 'meal timing', 'prolonged fast'],
  inflammation: ['inflammation', 'inflammatory', 'hs crp', 'c reactive protein', 'immune response', 'chronic inflammation'],
  nootropics: ['nootropic', 'nootropics', 'cognitive supplement', 'smart drugs', 'focus supplement'],
}

function parts(episode: ScanEpisode) {
  return {
    title: normalize(episode.title || ''),
    description: normalize(episode.description || ''),
    takeaways: normalize((episode.takeaways || []).join(' ')),
  }
}

/** The description supplies the automatic-scan threshold; title and takeaways add context. */
export function episodeWordCount(episode: ScanEpisode): number {
  return normalize(episode.description || '').split(' ').filter(Boolean).length
}

/** Text sent to the editor-only AI scan. */
export function episodePlainText(episode: ScanEpisode): string {
  return [episode.title, episode.description, ...(episode.takeaways || [])]
    .map(line => (line || '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').trim()).filter(Boolean).join('\n')
}

/** Reuse the article's keyword and related-idea scan for Insights entries. */
export function episodeForMentionScan(episode: ScanEpisode): ScanArticle {
  return { title: episode.title || '', excerpt: episode.description || '', body: episode.takeaways || [] }
}

/** An episode is worth tagging when either its primary topic or its Insights items are missing. */
export function episodeNeedsTags(episode: { topics?: unknown; entities?: unknown }): boolean {
  const hasTags = (value: unknown) => Array.isArray(value) && value.some(item => typeof item === 'string' && !!item.trim())
  return !hasTags(episode.topics) || !hasTags(episode.entities)
}

export function episodeScanDue(words: number, scannedAt: number | null): boolean {
  if (words < MIN_EPISODE_SCAN_WORDS) return false
  if (scannedAt == null) return true
  return Math.abs(words - scannedAt) >= Math.max(DRIFT_WORDS, scannedAt * DRIFT_SHARE)
}

/** Topics indicated by the episode's keywords, most relevant first. */
export function scanEpisodeTopics(episode: ScanEpisode, topics: ScanTopic[]): string[] {
  const text = parts(episode)
  const all = [text.title, text.description, text.takeaways].join(' ')
  return topics.map((topic, index) => {
    const names = [...new Set([topic.name || '', topic.slug.replace(/-/g, ' ')].map(normalize))].filter(term => term.length >= 3)
    const titleName = names.reduce((sum, term) => sum + count(text.title, term), 0)
    const descriptionName = names.reduce((sum, term) => sum + count(text.description, term), 0)
    const ideas = [...new Set((TOPIC_KEYWORDS[topic.slug] || []).map(normalize))].filter(term => term.length >= 3 && !names.includes(term))
    const hits = ideas.map(idea => ({ all: count(all, idea), title: count(text.title, idea) })).filter(hit => hit.all > 0)
    const distinct = hits.length
    const total = hits.reduce((sum, hit) => sum + hit.all, 0)
    const leading = hits.reduce((sum, hit) => sum + hit.title, 0)
    const named = titleName > 0 || descriptionName > 0
    const about = distinct >= 2 && total >= 3
    const score = titleName * 120 + descriptionName * 40 + leading * 20 + distinct * 5 + total
    return { slug: topic.slug, index, score, keep: named || about }
  }).filter(item => item.keep).sort((a, b) => b.score - a.score || a.index - b.index).map(item => item.slug)
}

/** Automatic tagging chooses one primary topic and never displaces an editor's selection. */
export function mergeEpisodeTopic(current: string[], found: string[], dismissed: string[] = []): { next: string[]; added: string[] } {
  if (current.length) return { next: current, added: [] }
  const added = [...new Set(found)].filter(slug => !dismissed.includes(slug)).slice(0, 1)
  return { next: [...current, ...added], added }
}

/** A compact topic description for the AI's semantic decision. */
export function topicAbout(topic: ScanTopic): string {
  return [topic.question, topic.summary].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim().slice(0, 400)
}
