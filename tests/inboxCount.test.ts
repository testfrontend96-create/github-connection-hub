import { expect, test } from 'bun:test'
import { pendingCountAfterToggle } from '../src/admin/inboxCount'

test('completing a pending submission lowers the Inbox count immediately', () => {
  expect(pendingCountAfterToggle(3, false)).toBe(2)
})

test('reopening a completed submission raises the Inbox count immediately', () => {
  expect(pendingCountAfterToggle(2, true)).toBe(3)
})

test('the pending count never becomes negative', () => {
  expect(pendingCountAfterToggle(0, false)).toBe(0)
})
