import { cleanup, render, waitFor } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EpisodeTagReview } from './EpisodeTagReview'

const { maybeSingle, stage } = vi.hoisted(() => ({ maybeSingle: vi.fn(), stage: vi.fn() }))
vi.mock('../integrations/supabase/client', () => ({
  supabase: { from: vi.fn(() => ({ select: () => ({ eq: () => ({ maybeSingle }) }) })) },
}))
vi.mock('./Drafts', () => ({ useDrafts: () => ({ stage }) }))
vi.mock('./role', () => ({ canEdit: () => true }))

const slug = 'why-most-wellness-protocols-don-t-stick-energy-mindset-quantum-healing'

describe('one-time episode tag review', () => {
  beforeEach(() => {
    maybeSingle.mockReset()
    stage.mockReset()
    maybeSingle.mockResolvedValue({ data: { value: { suggestions: [{ slug, topics: ['sleep'], entities: ['magnesium'] }] } }, error: null })
  })
  afterEach(() => cleanup())

  it('stages saved suggestions and removes the review payload on publish', async () => {
    const write = vi.fn().mockResolvedValue(true)
    render(<EpisodeTagReview rows={[{ kind: 'episode', slug, data: { topics: ['longevity'] }, visible: true, deleted: false, sort: null }]} write={write} />)
    await waitFor(() => expect(write).toHaveBeenCalledWith(slug, { data: { topics: ['longevity'], entities: ['magnesium'] } }, 'edit'))
    expect(stage).toHaveBeenCalledWith({ table: 'site_settings', key: 'episode_tag_review', operation: 'delete' })
  })

  it('stages feed-only episodes even before the feed catalog is available', async () => {
    maybeSingle.mockResolvedValue({ data: { value: { suggestions: [{ slug: 'feed-only-episode', topics: ['sleep'], entities: ['magnesium'] }] } }, error: null })
    const write = vi.fn().mockResolvedValue(true)
    render(<EpisodeTagReview rows={[]} write={write} />)
    await waitFor(() => expect(write).toHaveBeenCalledWith('feed-only-episode', { data: { topics: ['sleep'], entities: ['magnesium'] } }, 'edit'))
  })

  it('stages suggestions once under development remount checks', async () => {
    const write = vi.fn().mockResolvedValue(true)
    render(<StrictMode><EpisodeTagReview rows={[]} write={write} /></StrictMode>)
    await waitFor(() => expect(stage).toHaveBeenCalledTimes(1))
    expect(write).toHaveBeenCalledTimes(1)
  })

  it('does nothing when no one-time review is waiting', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null })
    const write = vi.fn()
    render(<EpisodeTagReview rows={[]} write={write} />)
    await waitFor(() => expect(maybeSingle).toHaveBeenCalled())
    expect(write).not.toHaveBeenCalled()
    expect(stage).not.toHaveBeenCalled()
  })
})
