// A detail page's own text, left out of the light copy every page starts from.
import { getContentDetail } from './contentDetail.functions'
import { localDetail, serverDetail } from './remote'
import type { ContentDetail, DetailKind } from './contentWeight'

/**
 * For route loaders. The server reads its full copy; the browser uses the full
 * content once its background load has arrived and asks the server before that.
 */
export async function loadContentDetail(kind: DetailKind, key: string | undefined): Promise<ContentDetail> {
  if (!key) return null
  if (typeof window === 'undefined') return serverDetail(kind, key)
  const local = localDetail(kind, key)
  return local !== undefined ? local : getContentDetail({ data: { kind, key } })
}
