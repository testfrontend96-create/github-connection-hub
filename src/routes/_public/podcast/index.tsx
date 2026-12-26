import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Podcast from '../../../pages/Podcast'

export const Route = createFileRoute('/_public/podcast/')({
  head: ({ match }) => pageHead(match),
  component: Podcast,
})
