/** Measures how long a page is actually on screen, and formats averages for Admin. */
export const MAX_VISIT_SECONDS = 1800

/** Counts only the time the page is visible; `take` hands out whole seconds not yet reported. */
export function createActiveTimer(now: number, visible: boolean, cap = MAX_VISIT_SECONDS) {
  let since: number | null = visible ? now : null
  let activeMs = 0
  let reported = 0
  const settle = (t: number) => { if (since !== null) { activeMs += Math.max(0, t - since); since = t } }
  return {
    show(t: number) { if (since === null) since = t },
    hide(t: number) { settle(t); since = null },
    take(t: number) {
      settle(t)
      const total = Math.min(cap, Math.floor(activeMs / 1000))
      const due = total - reported
      reported = total
      return due
    },
  }
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds))
  const m = Math.floor(s / 60)
  return m ? (s % 60 ? `${m}m ${s % 60}s` : `${m}m`) : `${s}s`
}
