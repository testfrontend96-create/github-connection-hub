import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../../lib/seoHead'
import Podcast from '../../../pages/Podcast'
import { useLocation } from '../../../lib/hubRouter'

export const Route = createFileRoute('/_public/podcast/')({
  head: ({ match }) => pageHead(match),
  component: PodcastPage,
})

// A fresh Podcast per history entry, so Back restores that visit's filters and position.
function PodcastPage() {
  const { key } = useLocation()
  return <Podcast key={key} />
}
