import { E, T, type Any } from '../lib/data'
import { Img } from './Img'

const pictures = import.meta.glob('../assets/knowledge/webp/*.asset.json', { eager: true, import: 'default' }) as Record<string, { url: string }>

export const knowledgePicture = (entry: Any): string | undefined => entry['image']
  || pictures[`../assets/knowledge/webp/${entry['slug']}.asset.json`]?.url
  || (entry['entities'] || []).map((slug: string) => E[slug]?.['image'] || pictures[`../assets/knowledge/webp/${slug}.asset.json`]?.url).find(Boolean)
  || (entry['topics'] || []).map((slug: string) => T[slug]?.['image']).find(Boolean)
  || T['metabolic-health']?.['image']

export function KnowledgePicture({ entry, className = 'kb-entry-picture', children }: { entry: Any; className?: string; children?: any }) {
  const image = knowledgePicture(entry)
  return image ? <span className={className}><Img src={image} alt="" maxW={className === 'kb-entry-picture' ? 240 : 600} loading="lazy" decoding="async" />{children}</span> : null
}