import { createIsomorphicFn } from '@tanstack/react-start'
import { supabase } from '../integrations/supabase/client'

export const readSavedContent = createIsomorphicFn()
  .server(async (light: boolean): Promise<{ data: unknown }> => {
    const server = await import('./savedContent.server')
    try { return await server.readSavedContent(light) }
    catch { return { data: null } }
  })
  .client(async (light: boolean): Promise<{ data: unknown }> => {
    return supabase.rpc('hub_page_content', { _light: light })
  })