import { createFileRoute, redirect } from '@tanstack/react-router'
import { searchRoute } from '../../lib/searchRoute'

// The standalone Search page is retired; old queries move to the best matching existing section.
export const Route = createFileRoute('/_public/search')({
  beforeLoad: ({ location }) => {
    const q = new URLSearchParams(location.searchStr).get('q') || ''
    const target = q.trim() ? searchRoute(q) : null
    const hash = location.hash ? { hash: location.hash } : {}
    if (target) {
      const url = new URL(target, 'https://hub.invalid')
      throw redirect({
        to: url.pathname, search: Object.fromEntries(url.searchParams) as never,
        statusCode: 301, replace: true, ...hash,
      })
    }
    throw redirect({ to: '/', statusCode: 301, replace: true, ...hash })
  },
})
