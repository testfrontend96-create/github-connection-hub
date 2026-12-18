import { expect, it } from 'bun:test'
import { INITIAL_INSTAGRAM_LIMIT, nextInstagramLimit } from '../src/admin/instagramPagination'

it('shows the latest ten posts initially', () => {
  expect(INITIAL_INSTAGRAM_LIMIT).toBe(10)
})

it('reveals twenty more posts at each expansion', () => {
  expect(nextInstagramLimit(10, 75)).toBe(30)
  expect(nextInstagramLimit(30, 75)).toBe(50)
})

it('reveals only the remaining posts when fewer than twenty remain', () => {
  expect(nextInstagramLimit(10, 17)).toBe(17)
})