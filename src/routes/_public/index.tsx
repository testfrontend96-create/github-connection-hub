import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Home from '../../pages/Home'

export const Route = createFileRoute('/_public/')({
  head: ({ match }) => pageHead(match),
  component: Home,
})
