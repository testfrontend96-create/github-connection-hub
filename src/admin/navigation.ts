import type { Kind } from '../lib/contentKinds'

export type AdminTab = 'home' | Kind | 'inbox' | 'admins' | 'history' | 'analytics'

const ADMIN_TABS: AdminTab[] = ['home', 'article', 'episode', 'topic', 'entity', 'howto', 'faq', 'biohacker', 'report', 'problem', 'social', 'event', 'inbox', 'admins', 'history', 'analytics']

export function adminTabFromParams(params: URLSearchParams): AdminTab {
  const value = params.get('tab') as AdminTab
  return ADMIN_TABS.includes(value) ? value : 'home'
}

export function adminTabParams(params: URLSearchParams, tab: AdminTab) {
  const next = new URLSearchParams(params)
  if (tab === 'home') next.delete('tab')
  else next.set('tab', tab)
  if (tab !== 'home') next.delete('feature')
  return next
}