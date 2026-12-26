import { readChoice } from './consent'
import { supabase } from '../integrations/supabase/client'
import { isLikelyBot } from './viewTarget'
import { HUB_MOUNTS } from './hubAddress'

export function canTrackFaqOpen(question: string, page: string, agent: string, automated: boolean, preview: boolean) {
  return question.trim().length > 0 && question.trim().length <= 500 && /^\/[a-zA-Z0-9/_-]*$/.test(page) && page.length <= 300 && !page.startsWith('/admin') && !preview && !isLikelyBot(agent, automated)
}

/** Only deliberate expansions count; an initially open answer is not an interaction. */
export function trackFaqOpen(question: string) {
  if (readChoice('analytics') !== 'granted') return
  let page = location.pathname
  const mount = HUB_MOUNTS.find(prefix => page === prefix || page.startsWith(`${prefix}/`))
  if (mount) page = page.slice(mount.length) || '/'
  let preview = new URLSearchParams(location.search).has('preview')
  try { preview ||= window.parent !== window && /\/admin\/?$/.test(window.parent.location.pathname) } catch { /* Cross-origin parent. */ }
  if (!canTrackFaqOpen(question, page, navigator.userAgent, navigator.webdriver, preview)) return
  try {
    const key = 'hub-faq-visit'
    let visit = sessionStorage.getItem(key)
    if (!visit) { visit = crypto.randomUUID(); sessionStorage.setItem(key, visit) }
    void supabase.rpc('record_faq_open', { _question: question.trim(), _page: page, _visit: visit, _agent: navigator.userAgent, _automated: navigator.webdriver === true }).then(() => {})
  } catch { /* Tracking must not prevent opening an answer. */ }
}