import { useState, type ImgHTMLAttributes } from 'react'
import { imageSrc } from '../lib/images'
import { hubPath } from '../lib/hubAddress'

/** Site-wide WebP image with a one-step fallback to the original artwork.
 *  The first request already carries the Hub mount for same-site pictures (`imageSrc`).
 *  `maxW` caps the delivered width for pictures that are shown small. */
export function Img({ src = '', maxW, onError, ...props }: ImgHTMLAttributes<HTMLImageElement> & { maxW?: number }) {
  const first = imageSrc(src, maxW)
  const original = hubPath(src)
  const [failed, setFailed] = useState('')
  const active = failed === first ? original : first
  return (
    <img
      {...props}
      src={active}
      onError={event => {
        if (active !== original) {
          setFailed(first)
          return
        }
        onError?.(event)
      }}
    />
  )
}
