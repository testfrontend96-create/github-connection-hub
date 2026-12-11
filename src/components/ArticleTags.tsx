import { useLayoutEffect, useRef, useState } from 'react'
import { E } from '../lib/data'
import { fittingTagCount } from '../lib/articleTagRelevance'
import { Mention } from './ui'

export function ArticleTags({ slugs }: { slugs: string[] }) {
  const ref = useRef<HTMLElement>(null)
  const [visible, setVisible] = useState(0)
  const key = slugs.join('|')
  useLayoutEffect(() => {
    const nav = ref.current
    if (!nav) return
    const measure = nav.querySelector<HTMLElement>('.article-tags-measure')
    if (!measure) return
    const update = () => setVisible(fittingTagCount(Array.from(measure.children, child => child.getBoundingClientRect().width), nav.clientWidth, parseFloat(getComputedStyle(nav).columnGap) || 0))
    const observer = new ResizeObserver(update)
    observer.observe(nav)
    observer.observe(measure)
    update()
    let active = true
    document.fonts.ready.then(() => { if (active) update() })
    return () => { active = false; observer.disconnect() }
  }, [key])
  return <nav ref={ref} className="mentions article-tags" aria-label="Knowledge Base entries">
    <span className="article-tags-measure" aria-hidden="true">{slugs.map(slug => <span className="mention" key={slug}>{E[slug]?.name}</span>)}</span>
    {slugs.slice(0, visible).map(slug => <Mention key={slug} slug={slug} />)}
  </nav>
}