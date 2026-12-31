import { useState, type ImgHTMLAttributes } from 'react'
import { imageSrc, sizeVariants } from '../lib/images'
import { hubPath } from '../lib/hubAddress'

/** Site-wide WebP image with a stepwise fallback to the original artwork.
 *  The first request already carries the Hub mount for same-site pictures (`imageSrc`).
 *  `maxW` caps the delivered width for pictures that are shown small; with `sizes`
 *  (how wide the picture is shown per screen) the browser also picks a smaller
 *  variant on small screens. */
export function Img({ src = '', maxW, sizes, onError, ...props }: ImgHTMLAttributes<HTMLImageElement> & { maxW?: number }) {
  const first = imageSrc(src, maxW)
  const original = hubPath(src)
  const variants = sizes && maxW ? sizeVariants(src, maxW) : undefined
  // Tried in order: size variants, the optimized picture, the original artwork.
  const steps = [
    ...(variants ? [{ src: first, srcSet: variants, sizes }] : []),
    { src: first },
    ...(original !== first ? [{ src: original }] : []),
  ]
  // Keyed on the picture, so a new one starts again from the first step.
  const [failed, setFailed] = useState({ of: '', step: 0 })
  const step = failed.of === first ? Math.min(failed.step, steps.length - 1) : 0
  const { src: active, ...responsive } = steps[step] ?? { src: first }
  return (
    <img
      key={active}
      {...props}
      {...responsive}
      src={active}
      onError={event => {
        if (step < steps.length - 1) {
          setFailed({ of: first, step: step + 1 })
          return
        }
        onError?.(event)
      }}
    />
  )
}
