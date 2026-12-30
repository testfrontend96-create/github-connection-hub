import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { EpisodeTagAssist } from './EpisodeTagAssist'

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }))
vi.mock('../integrations/supabase/client', () => ({ supabase: { functions: { invoke } } }))
vi.mock('./role', () => ({ canEdit: () => true }))
vi.mock('./fields', () => ({ FieldInput: ({ f, value }: any) => <div data-testid={`field-${f.k}`}>{(value || []).join(',')}</div> }))

const fields = [
  { k: 'topics', label: 'Topics', type: 'chips' as const, options: () => [['sleep', 'Sleep']] as [string, string][] },
  { k: 'entities', label: 'Insights items', type: 'chips' as const, options: () => [['magnesium', 'Magnesium']] as [string, string][] },
]
const description = 'A thoughtful conversation about daily choices, personal experiments, useful evidence, and how to make better health decisions over time with confidence.'

describe('podcast episode tag assistant', () => {
  afterEach(() => { vi.useRealTimers() })
  beforeEach(() => {
    invoke.mockReset()
    invoke.mockResolvedValue({ data: { topics: ['sleep'], slugs: ['magnesium'] }, error: null })
  })

  it('automatically scans a new episode with keywords and semantic AI', async () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    render(<EpisodeTagAssist fields={fields} episode={{ title: 'Daily experiments', description }} isNew onChange={onChange} />)
    await act(async () => { await vi.advanceTimersByTimeAsync(1000) })
    expect(invoke).toHaveBeenCalledWith('suggest-mentions', expect.objectContaining({ body: expect.objectContaining({ kind: 'episode', text: expect.stringContaining(description) }) }))
    expect(onChange).toHaveBeenCalledWith('topics', ['sleep'])
    expect(onChange).toHaveBeenCalledWith('entities', ['magnesium'])
    expect(screen.getByTestId('field-topics')).toBeInTheDocument()
    vi.useRealTimers()
  })

  it('does not automatically run AI for an existing episode', async () => {
    vi.useFakeTimers()
    render(<EpisodeTagAssist fields={fields} episode={{ title: 'Daily experiments', description }} isNew={false} onChange={vi.fn()} />)
    await act(async () => { await vi.advanceTimersByTimeAsync(1200) })
    expect(invoke).not.toHaveBeenCalled()
    vi.useRealTimers()
  })
})
