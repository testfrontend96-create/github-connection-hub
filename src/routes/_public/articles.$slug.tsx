import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Article from '../../pages/Article'
import NotFound from '../../pages/NotFound'
import { A } from '../../lib/data'
import { loadContentDetail } from '../../lib/contentDetail'

export const Route = createFileRoute('/_public/articles/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: async ({ params, location }) => {
    if (!('preview' in (location.search as Record<string, unknown>)) && !A[params.slug]) throw notFound()
    // Only this article's body is loaded and handed to the page: the built-in one and any saved in Admin.
    // The list of body files is itself imported on demand, so it stays out of every other page's startup code.
    const [detail, saved] = await Promise.all([
      import('../../lib/articleDetails').then((m) => m.loadBuiltInDetail(params.slug)),
      loadContentDetail('article', params.slug),
    ])
    return { detail, saved: saved?.['detail'] ?? null }
  },
  head: ({ match }) => pageHead(match),
  component: Article,
  notFoundComponent: NotFound,
})
