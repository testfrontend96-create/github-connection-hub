export type DraftChange = {
  table: 'content_items' | 'home_features' | 'site_settings'
  key: string
  kind?: string
  operation: 'upsert' | 'delete'
  value?: any
}
export const changeKey = (c: DraftChange) => `${c.table}:${c.kind || ''}:${c.key}`
function comparable(change: DraftChange): unknown {
  if (change.operation === 'delete') return null
  const value = { ...change.value }
  delete value.updated_at
  if (change.table === 'content_items' && change.kind === 'biohacker' && value.data) {
    value.data = { ...value.data }
    if (value.data.open !== true) delete value.data.open
  }
  if (change.table === 'home_features' && value.mode !== 'pinned') {
    value.item_kind = null; value.item_slug = null
  }
  if (change.table === 'site_settings' && change.key === 'social_hero' && value.mode !== 'pinned') delete value.postId
  return value
}
function stableValue(value: any): string {
  if (Array.isArray(value)) return `[${value.map(stableValue).join(',')}]`
  if (value && typeof value === 'object') return `{${Object.keys(value).filter(k => value[k] !== undefined).sort().map(k => `${JSON.stringify(k)}:${stableValue(value[k])}`).join(',')}}`
  return JSON.stringify(value)
}
export function stageChange(changes: DraftChange[], change: DraftChange, published?: DraftChange): DraftChange[] {
  const remaining = changes.filter(c => changeKey(c) !== changeKey(change))
  return published && stableValue(comparable(change)) === stableValue(comparable(published)) ? remaining : [...remaining, change]
}
export function overlayRows<T extends Record<string, any>>(rows: T[], changes: DraftChange[], table: DraftChange['table'], kind?: string): T[] {
  let out = [...rows]
  for (const c of changes.filter(c => c.table === table && (!kind || c.kind === kind))) {
    const key = table === 'home_features' ? 'slot' : table === 'site_settings' ? 'key' : 'slug'
    out = out.filter(r => r[key] !== c.key)
    if (c.operation !== 'delete') out.push((table === 'site_settings' ? { key: c.key, value: c.value } : c.value) as T)
  }
  return out
}