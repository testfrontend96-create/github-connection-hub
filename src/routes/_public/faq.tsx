import { createFileRoute } from '@tanstack/react-router'
import { Navigate } from '../../lib/hubRouter'
import { pageHead } from '../../lib/seoHead'

// FAQ lives in the Knowledge Base; the old address moves there in the browser.
export const Route = createFileRoute('/_public/faq')({
  head: ({ match }) => pageHead(match),
  component: () => <Navigate replace to="/knowledge-base?type=faq" />,
})
