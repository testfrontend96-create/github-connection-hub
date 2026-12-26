import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Episode from '../../../pages/Episode'
import NotFound from '../../../pages/NotFound'
import { EP } from '../../../lib/data'

export const Route = createFileRoute('/_public/podcast/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params }) => {
    if (!EP[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Episode,
  notFoundComponent: NotFound,
})
