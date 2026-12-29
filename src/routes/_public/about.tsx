import { createFileRoute, redirect } from '@tanstack/react-router'

// The standalone About page is retired; its old address returns to the Hub permanently.
export const Route = createFileRoute('/_public/about')({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: '/', statusCode: 301, replace: true,
      ...(location.hash ? { hash: location.hash } : {}),
    })
  },
})
