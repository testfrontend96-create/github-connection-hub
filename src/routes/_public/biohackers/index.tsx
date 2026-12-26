import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Biohackers from '../../../pages/Biohackers'

export const Route = createFileRoute('/_public/biohackers/')({
  head: ({ match }) => pageHead(match),
  component: Biohackers,
})
