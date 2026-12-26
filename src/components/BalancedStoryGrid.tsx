import { useLayoutEffect, useRef, type ReactNode } from 'react'

/** Balances small story copy while leaving lead stories and full titles intact. */
export function BalancedStoryGrid({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const grid = ref.current
    if (!grid) return
    const balance = () => {
      const stories = Array.from(grid.querySelectorAll<HTMLElement>(':scope > .story--sm'))
      for (const story of stories) {
        story.style.removeProperty('--story-copy-height')
        story.style.removeProperty('--story-description-lines')
      }
      const rows = new Map<number, { story: HTMLElement; height: number; fixed: number; line: number }[]>()
      for (const story of stories) {
        const copy = story.querySelector<HTMLElement>('.story-copy')
        const description = copy?.querySelector('p')
        if (!copy || !description) continue
        const height = copy.getBoundingClientRect().height
        const row = Math.round(story.getBoundingClientRect().top)
        const measurements = rows.get(row) || []
        measurements.push({ story, height, fixed: height - description.getBoundingClientRect().height, line: parseFloat(getComputedStyle(description).lineHeight) })
        rows.set(row, measurements)
      }
      for (const row of rows.values()) {
        if (row.length < 2) continue
        const heights = row.map(item => item.height).sort((a, b) => a - b)
        const target = Math.max(heights[Math.floor((heights.length - 1) / 2)] ?? 0, ...row.map(item => item.fixed))
        for (const { story, fixed, line } of row) {
          story.style.setProperty('--story-copy-height', `${target}px`)
          story.style.setProperty('--story-description-lines', String(Math.max(0, Math.floor((target - fixed + 0.5) / line))))
        }
      }
    }
    balance()
    let width = grid.getBoundingClientRect().width
    const observer = new ResizeObserver(() => {
      const nextWidth = grid.getBoundingClientRect().width
      if (nextWidth === width) return
      width = nextWidth
      balance()
    })
    observer.observe(grid)
    return () => observer.disconnect()
  }, [children])
  return <div className="sec-grid balanced-story-grid" ref={ref}>{children}</div>
}