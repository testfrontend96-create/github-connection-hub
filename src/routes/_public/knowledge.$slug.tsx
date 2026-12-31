import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Entity from '../../pages/Entity'
import NotFound from '../../pages/NotFound'
import { E } from '../../lib/data'
import { loadContentDetail } from '../../lib/contentDetail'

export const Route = createFileRoute('/_public/knowledge/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: async ({ params }) => {
    if (!E[params.slug]) throw notFound()
    // Only this entry's body and key facts are loaded: the built-in ones, then any saved in Admin over them.
    // The list of body files is itself imported on demand, so it stays out of every other page's startup code.
    const [builtIn, saved] = await Promise.all([
      import('../../lib/entryDetails').then((m) => m.loadBuiltInEntry(params.slug)),
      loadContentDetail('entity', params.slug),
    ])
    return { detail: { ...(builtIn || {}), ...(saved || {}) } }
  },
  head: ({ match }) => pageHead(match),
  component: Entity,
  notFoundComponent: NotFound,
})
