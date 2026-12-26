import { createFileRoute, notFound } from '@tanstack/react-router'
import NotFound from '../../pages/NotFound'
import { pageHead } from '../../lib/seoHead'

// Any other address: the Hub's own "not found" page inside the usual header and footer, answered as 404.
export const Route = createFileRoute('/_public/$')({
  loader: () => { throw notFound() },
  head: ({ match }) => pageHead(match),
  component: NotFound,
  notFoundComponent: NotFound,
})
