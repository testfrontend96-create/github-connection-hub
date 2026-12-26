/** Apply a completed/reopened submission to the pending Inbox count. */
export function pendingCountAfterToggle(count: number, wasDone: boolean) {
  return Math.max(0, count + (wasDone ? 1 : -1))
}

export const DEFAULT_INBOX_KIND = 'newsletter' as const

/** Read subscribers stay visible; completed suggestions remain optional. */
export function inboxEntryVisible(kind: 'newsletter' | 'biohacker', done: boolean, showDone: boolean) {
  return kind === 'newsletter' || showDone || !done
}
