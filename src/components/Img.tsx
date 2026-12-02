import { useState, type ImgHTMLAttributes } from 'react'
import { webpUrl } from '../lib/images'
import { hubPath } from '../lib/hubAddress'

/** Site-wide WebP image with a one-step fallback to the original artwork. */
export function Img({ src = '', onError, ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  const optimized = webpUrl(src)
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
