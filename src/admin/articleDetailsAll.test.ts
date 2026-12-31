import { describe, expect, it } from 'vitest'
import { builtInDetail } from './articleDetailsAll'
import { loadBuiltInDetail } from '../lib/articleDetails'

describe('built-in article bodies', () => {
  it('gives Admin the same body the public article page loads on demand', async () => {
    const slug = '13-best-sleep-gadgets'
    const onDemand = await loadBuiltInDetail(slug)
    expect(onDemand.blocks.length).toBeGreaterThan(0)
    expect(builtInDetail(slug)).toEqual(onDemand)
    expect(builtInDetail(slug)).toBe(builtInDetail(slug))
  })

  it('reports an article without a built-in body as missing in both places', async () => {
    expect(await loadBuiltInDetail('no-such-article')).toBeNull()
    expect(builtInDetail('no-such-article')).toBeUndefined()
  })
})
