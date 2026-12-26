import { createFileRoute } from '@tanstack/react-router'
import { Navigate, useLocation } from '../../lib/hubRouter'
import { pageHead } from '../../lib/seoHead'

export const Route = createFileRoute('/_public/problems/$slug')({
  head: ({ match }) => pageHead(match),
  component: LegacyProblem,
})

function LegacyProblem() {
  const { pathname, search, hash } = useLocation()
  return <Navigate replace to={`${pathname.replace(/^\/problems\//, '/interests/')}${search}${hash ? `#${hash.replace(/^#/, '')}` : ''}`} />
}
