import { expect, test } from 'bun:test'
import { DEFAULT_INBOX_KIND, inboxEntryVisible, pendingCountAfterToggle } from '../src/admin/inboxCount'

test('subscribers are the default Inbox tab', () => {
  expect(DEFAULT_INBOX_KIND).toBe('newsletter')
})

test('read and unread subscribers appear together by default', () => {
  expect(inboxEntryVisible('newsletter', true, false)).toBe(true)
  expect(inboxEntryVisible('newsletter', false, false)).toBe(true)
})

test('suggestions keep the Show Completed filter', () => {
  expect(inboxEntryVisible('biohacker', true, false)).toBe(false)
  expect(inboxEntryVisible('biohacker', true, true)).toBe(true)
  expect(inboxEntryVisible('biohacker', false, false)).toBe(true)
})

test('completing a pending submission lowers the Inbox count immediately', () => {
  expect(pendingCountAfterToggle(3, false)).toBe(2)
})

test('reopening a completed submission raises the Inbox count immediately', () => {
  expect(pendingCountAfterToggle(2, true)).toBe(3)
})

test('the pending count never becomes negative', () => {
  expect(pendingCountAfterToggle(0, false)).toBe(0)
})
