// Shapes and formatting for the saved visitor statistics shown to Admins.
export type StatsData = {
  totals: { visits: number; pageviews: number; pagesPerVisit: number; visitSeconds: number; bounceRate: number }
  days: [string, number, number][] // date, visits, page views
  pages: [string, number][]
  sources: [string, number][]
  devices: [string, number][]
  countries: [string, number][]
}

export const formatDuration = (seconds: number) => {
  const s = Math.max(0, Math.round(seconds))
  return s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
// Dates are calendar days (UTC buckets), so format the text itself rather than a local Date.
export const formatDay = (iso: string, year = false) => {
  const [y, m, d] = iso.split('-').map(Number)
  return `${MONTHS[m - 1]} ${d}${year ? `, ${y}` : ''}`
}
