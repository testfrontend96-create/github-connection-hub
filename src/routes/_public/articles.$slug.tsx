import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Article from '../../pages/Article'
import NotFound from '../../pages/NotFound'
import { A } from '../../lib/data'

export const Route = createFileRoute('/_public/articles/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params, location }) => {
    if (!('preview' in (location.search as Record<string, unknown>)) && !A[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Article,
  notFoundComponent: NotFound,
})
