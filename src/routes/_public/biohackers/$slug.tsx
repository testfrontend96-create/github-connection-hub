import { createFileRoute, notFound } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Profile from '../../../pages/Profile'
import NotFound from '../../../pages/NotFound'
import { H } from '../../../lib/data'

export const Route = createFileRoute('/_public/biohackers/$slug')({
  // An address without a matching entry answers 404 rather than an empty page.
  loader: ({ params }) => {
    if (!H[params.slug]) throw notFound()
  },
  head: ({ match }) => pageHead(match),
  component: Profile,
  notFoundComponent: NotFound,
})
