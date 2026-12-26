import { readChoice } from './consent'
import { supabase } from '../integrations/supabase/client'
import { keyOf } from './overrides'
import { isLikelyBot } from './viewTarget'

export const socialPlatformId = (platform: { _slug?: string; slug?: string; name?: string }) =>
  platform._slug || platform.slug || keyOf(platform.name || '')

export function canTrackSocialOpen(platform: string, agent: string, automated: boolean, preview: boolean) {
  return /^[a-z0-9-]{1,100}$/.test(platform) && !preview && !isLikelyBot(agent, automated)
}

/** Counts Hub outbound openings, not visits or views on the social platform. */
export function trackSocialOpen(platform: string) {
  if (readChoice('analytics') !== 'granted') return
  let preview = new URLSearchParams(location.search).has('preview')
  try { preview ||= window.parent !== window && /\/admin\/?$/.test(window.parent.location.pathname) } catch { /* Cross-origin parents are not Admin previews. */ }
  if (!canTrackSocialOpen(platform, navigator.userAgent, navigator.webdriver, preview)) return
  const key = 'hub-social-visit'
  let visit = sessionStorage.getItem(key)
  if (!visit) { visit = crypto.randomUUID(); sessionStorage.setItem(key, visit) }
  void supabase.rpc('record_social_open', { _platform: platform, _visit: visit, _agent: navigator.userAgent, _automated: navigator.webdriver === true }).then(() => {})
}
