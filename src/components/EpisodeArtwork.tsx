import { useEffect, useState } from 'react'
import { Img } from './Img'

/** Keep the cover visible while the optional animation loads. */
export default function EpisodeArtwork({ image, preview }: { image: string; preview?: string }) {
  const [ready, setReady] = useState<string>()
  useEffect(() => {
    setReady(undefined)
    if (!preview) return
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
    let cancelled = false
    const animation = new Image()
    const update = () => {
      if (motion.matches) setReady(undefined)
      else if (animation.complete && animation.naturalWidth > 0) setReady(preview)
    }
    animation.onload = () => { if (!cancelled) update() }
    // The cover and page paint first; the small preview downloads independently.
    const timer = window.setTimeout(() => {
      if (!motion.matches) animation.src = preview
    }, 800)
    const preferenceChanged = () => {
      if (!motion.matches && !animation.src) animation.src = preview
      update()
    }
    motion.addEventListener('change', preferenceChanged)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      animation.onload = null
      motion.removeEventListener('change', preferenceChanged)
    }
  }, [preview])
  return <Img className="ep-hero-cover" src={ready || image} maxW={1400} alt={ready ? 'Five-second opening preview of this episode' : ''} onError={() => setReady(undefined)} />
}