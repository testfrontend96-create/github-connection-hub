import { useState, type ImgHTMLAttributes } from 'react'
import { webpUrl } from '../lib/images'

/** Site-wide WebP image with a one-step fallback to the original artwork. */
export function Img({ src = '', onError, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const optimized = webpUrl(src)
  const [failed, setFailed] = useState('')
  const active = failed === optimized ? src : optimized
  return (
    <img
      {...props}
      src={active}
      onError={event => {
        if (active !== src) {
          setFailed(optimized)
          return
        }
        onError?.(event)
      }}
    />
  )
}
