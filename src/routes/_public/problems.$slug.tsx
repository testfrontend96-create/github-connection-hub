import { createFileRoute, redirect } from '@tanstack/react-router'

// Problems were renamed Interests; old addresses move to the matching page permanently.
export const Route = createFileRoute('/_public/problems/$slug')({
  beforeLoad: ({ params, location }) => {
    throw redirect({
      to: '/interests/$slug', params: { slug: params.slug }, search: location.search as never, statusCode: 301, replace: true,
      ...(location.hash ? { hash: location.hash } : {}),
    })
  },
})
