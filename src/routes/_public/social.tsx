import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Social from '../../pages/Social'

export const Route = createFileRoute('/_public/social')({
  head: ({ match }) => pageHead(match),
  component: Social,
})
