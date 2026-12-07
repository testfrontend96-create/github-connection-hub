import { useState, type ImgHTMLAttributes } from 'react'
import { webpUrl } from '../lib/images'
import { hubPath } from '../lib/hubAddress'

/** Site-wide WebP image with a one-step fallback to the original artwork.
 *  `maxW` caps the delivered width for pictures that are shown small. */
export function Img({ src = '', maxW, onError, ...props }: ImgHTMLAttributes<HTMLImageElement> & { maxW?: number }) {
  const optimized = webpUrl(src, maxW)
  const original = hubPath(src)
  const [failed, setFailed] = useState('')
  const active = failed === optimized || optimized === src ? original : optimized
  return (
    <img
      {...props}
      src={active}
      onError={event => {
        if (active !== original) {
          setFailed(optimized)
          return
        }
        onError?.(event)
      }}
    />
  )
}
