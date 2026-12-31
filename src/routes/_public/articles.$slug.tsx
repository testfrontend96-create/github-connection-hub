import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Article from '../../pages/Article'
import NotFound from '../../pages/NotFound'
import { A } from '../../lib/data'
import { loadBuiltInDetail } from '../../lib/articleDetails'

export const Route = createFileRoute('/_public/articles/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: async ({ params, location }) => {
    if (!('preview' in (location.search as Record<string, unknown>)) && !A[params.slug]) throw notFound()
    // Only this article's built-in body is loaded and handed to the page.
    return { detail: await loadBuiltInDetail(params.slug) }
  },
  head: ({ match }) => pageHead(match),
  component: Article,
  notFoundComponent: NotFound,
})
