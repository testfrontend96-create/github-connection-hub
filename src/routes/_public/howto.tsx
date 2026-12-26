import { createFileRoute } from '@tanstack/react-router'
import { Navigate, useLocation } from '../../lib/hubRouter'
import { pageHead } from '../../lib/seoHead'

export const Route = createFileRoute('/_public/howto')({
  head: ({ match }) => pageHead(match),
  component: LegacyHowTo,
})

function LegacyHowTo() {
  const { hash } = useLocation()
  return <Navigate replace to={`/knowledge-base?type=howto${hash ? `#${hash.replace(/^#/, '')}` : ''}`} />
}
