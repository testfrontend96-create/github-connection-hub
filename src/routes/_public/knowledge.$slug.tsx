import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Entity from '../../pages/Entity'
import NotFound from '../../pages/NotFound'
import { E } from '../../lib/data'

export const Route = createFileRoute('/_public/knowledge/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params }) => {
    if (!E[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Entity,
  notFoundComponent: NotFound,
})
