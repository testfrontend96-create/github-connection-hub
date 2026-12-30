import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import Blog from '../../pages/Blog'
import { useLocation } from '../../lib/hubRouter'

export const Route = createFileRoute('/_public/blog')({
  head: ({ match }) => pageHead(match),
  component: BlogPage,
})

// A fresh Blog per history entry, so Back restores that visit's filters and loaded articles.
function BlogPage() {
  const { key } = useLocation()
  return <Blog key={key} />
}
