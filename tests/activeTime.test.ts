import { describe, expect, it } from 'bun:test'
import { createActiveTimer, formatDuration } from '../src/lib/activeTime'
import { timeTarget } from '../src/lib/viewTarget'

describe('time on page', () => {
  it('counts only the time the page is visible', () => {
    const t = createActiveTimer(0, true)
    t.hide(10_000)          // 10s read, then the tab goes to the background
    t.show(600_000)         // ten minutes away are not counted
    expect(t.take(605_500)).toBe(15)
  })
  it('never reports the same seconds twice and carries part-seconds over', () => {
    const t = createActiveTimer(0, true)
    expect(t.take(2_600)).toBe(2)
    expect(t.take(3_100)).toBe(1)
    expect(t.take(3_100)).toBe(0)
  })
  it('starts paused in a background tab and stops at 30 minutes per visit', () => {
    const t = createActiveTimer(0, false)
    expect(t.take(50_000)).toBe(0)
    t.show(50_000)
    expect(t.take(50_000 + 3 * 3_600_000)).toBe(1800)
    expect(t.take(50_000 + 4 * 3_600_000)).toBe(0)
  })
  it('times every public page, including articles and episodes, but not Admin', () => {
    expect(timeTarget('/articles/longevity-diet')).toEqual({ kind: 'article', slug: 'longevity-diet' })
    expect(timeTarget('/podcast/ep-1/')).toEqual({ kind: 'episode', slug: 'ep-1' })
    expect(timeTarget('/blog')).toEqual({ kind: 'page', slug: 'blog' })
    expect(timeTarget('/admin')).toBeNull()
  })
  it('shows averages as minutes and seconds', () => {
    expect([45, 60, 165].map(formatDuration)).toEqual(['45s', '1m', '2m 45s'])
  })
})
