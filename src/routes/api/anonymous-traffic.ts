import { createFileRoute } from '@tanstack/react-router'
import { recordAnonymousTraffic } from '../../lib/anonymousTraffic.server'

// The Traffic Log switch is re-read at most twice a minute per server instance.
let switchRead = { at: 0, until: 0 }

export const Route = createFileRoute('/api/anonymous-traffic')({
  server: {
    handlers: {
      OPTIONS: ({ request }) => recordAnonymousTraffic(request, async () => ({ error: null })),
      POST: ({ request }) => recordAnonymousTraffic(request, async (name, args) => {
        const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
        return supabaseAdmin.rpc(name, args)
      }, {
        active: async () => {
          const now = Date.now()
          if (now - switchRead.at > 30_000) {
            const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
            const { data } = await supabaseAdmin.from('traffic_detail_settings').select('active_until').maybeSingle()
            switchRead = { at: now, until: data?.active_until ? Date.parse(data.active_until) : 0 }
          }
          return switchRead.until > now
        },
        view: async row => {
          const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
          return supabaseAdmin.rpc('log_traffic_detail', { _row: row })
        },
        time: async (view, seconds) => {
          const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
          return supabaseAdmin.rpc('log_traffic_detail_time', { _view: view, _seconds: seconds })
        },
      }, async (token, section, source) => {
        const { supabaseAdmin } = await import('../../integrations/supabase/client.server')
        return supabaseAdmin.rpc('record_hub_visitor', { _token: token, _section: section, _source: source })
      }),
    },
  },
})