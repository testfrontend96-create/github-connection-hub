import { createFileRoute, redirect } from '@tanstack/react-router'

// FAQ lives in the Knowledge Base; the old address moves there permanently.
export const Route = createFileRoute('/_public/faq')({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: '/knowledge-base', search: { type: 'faq' } as never, statusCode: 301, replace: true,
      ...(location.hash ? { hash: location.hash } : {}),
    })
  },
})
