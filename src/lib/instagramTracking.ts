import { readChoice } from './consent'
import { supabase } from '../integrations/supabase/client'
import { isLikelyBot } from './viewTarget'

export function canTrackInstagramOpen(id: string, agent: string, automated: boolean, preview: boolean) {
  return /^[A-Za-z0-9_-]{1,100}$/.test(id) && !preview && !isLikelyBot(agent, automated)
}

/** Counts Hub outbound openings, not Instagram platform views. */
export function trackInstagramOpen(id: string) {
  if (readChoice('analytics') !== 'granted') return
  let preview = new URLSearchParams(location.search).has('preview')
  try { preview ||= window.parent !== window && /\/admin\/?$/.test(window.parent.location.pathname) } catch { /* Cross-origin parents are not Admin previews. */ }
  if (!canTrackInstagramOpen(id, navigator.userAgent, navigator.webdriver, preview)) return
  const key = 'hub-instagram-visit'
  let visit = sessionStorage.getItem(key)
  if (!visit) { visit = crypto.randomUUID(); sessionStorage.setItem(key, visit) }
  void supabase.rpc('record_instagram_open', { _post_id: id, _visit: visit, _agent: navigator.userAgent, _automated: navigator.webdriver === true }).then(() => {})
}