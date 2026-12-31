import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Episode from '../../../pages/Episode'
import NotFound from '../../../pages/NotFound'
import { EP } from '../../../lib/data'
import { loadContentDetail } from '../../../lib/contentDetail'

export const Route = createFileRoute('/_public/podcast/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: async ({ params }) => {
    const episode = EP[params.slug]
    if (!episode) throw notFound()
    // Lists carry a preview; the whole description is loaded for this episode only.
    return { detail: await loadContentDetail('episode', episode['guid']) }
  },
  head: ({ match }) => pageHead(match),
  component: Episode,
  notFoundComponent: NotFound,
})
