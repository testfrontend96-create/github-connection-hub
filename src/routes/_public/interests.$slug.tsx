import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Problem from '../../pages/Problem'
import NotFound from '../../pages/NotFound'
import { PR } from '../../lib/data'

export const Route = createFileRoute('/_public/interests/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params }) => {
    if (!PR[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Problem,
  notFoundComponent: NotFound,
})
