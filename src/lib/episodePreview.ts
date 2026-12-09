import opening from '../assets/podcast/mitochondrial-peptides-opening.webp.asset.json'

/** Pilot preview stays tied to the established episode URL, not its live title. */
export function episodePreview(slug: string | undefined): string | undefined {
  return slug === 'how-top-athletes-and-ceos-hack-energy-with-mitochondrial-peptides'
    ? opening.url
    : undefined
}