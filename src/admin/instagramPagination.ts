export const INITIAL_INSTAGRAM_LIMIT = 10
export const INSTAGRAM_EXPAND_SIZE = 20

export function nextInstagramLimit(current: number, total: number) {
  return Math.min(current + INSTAGRAM_EXPAND_SIZE, total)
}