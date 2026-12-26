import { createFileRoute, redirect } from '@tanstack/react-router'

// How To guides live in the Knowledge Base; the old address moves there permanently.
export const Route = createFileRoute('/_public/howto')({
  beforeLoad: ({ location }) => {
    throw redirect({
      to: '/knowledge-base', search: { type: 'howto' } as never, statusCode: 301, replace: true,
      ...(location.hash ? { hash: location.hash } : {}),
    })
  },
})
