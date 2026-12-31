import { createServerFn } from '@tanstack/react-start'
import { serverDetail } from './remote'
import type { DetailKind } from './contentWeight'

/** The text the light startup copy leaves out for one public item (contentWeight.ts). */
export const getContentDetail = createServerFn({ method: 'GET' })
  // Checked by hand: a schema library here would be added to every page's startup code.
  .inputValidator((d: unknown) => {
    const { kind, key } = (d ?? {}) as { kind?: unknown; key?: unknown }
    if ((kind !== 'episode' && kind !== 'article' && kind !== 'entity') || typeof key !== 'string' || !key || key.length > 300) throw new Error('Invalid request')
    return { kind: kind as DetailKind, key }
  })
  .handler(async ({ data }) => serverDetail(data.kind, data.key))
