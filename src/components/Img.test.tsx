import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Img } from './Img'

afterEach(cleanup)
describe('replacement artwork', () => {
  it('removes the old image element immediately when its published source changes', () => {
    const { rerender } = render(<Img src="/assets/old.webp" alt="Story cover" />)
    const old = screen.getByRole('img', { name: 'Story cover' })
    rerender(<Img src="/assets/latest.webp" alt="Story cover" />)
    const latest = screen.getByRole('img', { name: 'Story cover' })
    expect(latest).not.toBe(old)
    expect(old.isConnected).toBe(false)
    expect(latest).toHaveAttribute('src', '/assets/latest.webp')
  })
  it('restarts failed optimization for a new picture and never falls back to the previous picture', () => {
    const { rerender } = render(<Img src="https://example.com/old.jpg" alt="Story cover" />)
    fireEvent.error(screen.getByRole('img', { name: 'Story cover' }))
    expect(screen.getByRole('img', { name: 'Story cover' })).toHaveAttribute('src', 'https://example.com/old.jpg')
    rerender(<Img src="https://example.com/latest.jpg" alt="Story cover" />)
    expect(screen.getByRole('img', { name: 'Story cover' }).getAttribute('src')).toContain('latest.jpg')
    fireEvent.error(screen.getByRole('img', { name: 'Story cover' }))
    expect(screen.getByRole('img', { name: 'Story cover' })).toHaveAttribute('src', 'https://example.com/latest.jpg')
  })
})