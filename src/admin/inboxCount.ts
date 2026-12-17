/** Apply a completed/reopened submission to the pending Inbox count. */
export function pendingCountAfterToggle(count: number, wasDone: boolean) {
  return Math.max(0, count + (wasDone ? 1 : -1))
}
