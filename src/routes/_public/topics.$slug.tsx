import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Topic from '../../pages/Topic'
import NotFound from '../../pages/NotFound'
import { T } from '../../lib/data'

export const Route = createFileRoute('/_public/topics/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params }) => {
    if (!T[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Topic,
  notFoundComponent: NotFound,
})
