// Match the public article's shallow detail merge: saved fields win, while
// fields absent from saved edits retain their built-in values.
export function mergeArticleDetail(base: Record<string, any> | undefined, edit: Record<string, any> | undefined) {
  return { ...(base || {}), ...(edit || {}) }
}