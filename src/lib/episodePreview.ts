import opening from '../assets/podcast/mitochondrial-peptides-opening.webp.asset.json'

/** Loading the animation never starts playback until the picture is hovered. */
export function episodeArtworkSource(image: string, ready: string | undefined, hovered: boolean): string {
  return hovered && ready ? ready : image
}

/** Pilot preview stays tied to the established episode URL, not its live title. */
export function episodePreview(slug: string | undefined): string | undefined {
  return slug === 'how-top-athletes-and-ceos-hack-energy-with-mitochondrial-peptides'
    ? opening.url
    : undefined
}