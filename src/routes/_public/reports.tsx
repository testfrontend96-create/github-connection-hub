import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Simple from '../../pages/Simple'

export const Route = createFileRoute('/_public/reports')({
  head: ({ match }) => pageHead(match),
  component: () => <Simple which="reports" />,
})
