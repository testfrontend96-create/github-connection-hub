import { expect, test } from 'bun:test'
import { formatDuration, formatDay } from '../src/admin/statsFormat'

test('visit length reads as seconds, then minutes and seconds', () => {
  expect(formatDuration(58)).toBe('58s')
  expect(formatDuration(125.36)).toBe('2m 05s')
})

test('days keep their calendar date whatever the viewer time zone', () => {
  expect(formatDay('2026-12-02')).toBe('Dec 2')
  expect(formatDay('2026-12-17', true)).toBe('Dec 17, 2026')
})
