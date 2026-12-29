import { createFileRoute } from '@tanstack/react-router'
import { recordAnonymousTraffic } from '../../lib/anonymousTraffic.server'

export const Route = createFileRoute('/api/anonymous-traffic')({
  server: {
    handlers: {
      OPTIONS: ({ request }) => recordAnonymousTraffic(request, async () => ({ error: null })),
      POST: ({ request }) => recordAnonymousTraffic(request, async (name, args) => {
        const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
        return supabaseAdmin.rpc(name, args)
      }),
    },
  },
})