import { hubBase } from './hubAddress'
import { isLikelyBot } from './viewTarget'

/** Strip queries; retain only public guide anchors, never personal URL parameters. */
export function hubLinkDestination(href: string, current: string): string | null {
  try {
    const base = new URL(current)
    const target = new URL(href, base)
    if (target.protocol !== 'https:' && target.origin !== base.origin) return null
    if (target.origin !== base.origin) return `${target.origin}${target.pathname}`
    const mount = hubBase(target.pathname)
    if (hubBase(base.pathname) && !mount) return `${target.origin}${target.pathname}`
    const path = target.pathname.slice(mount.length).replace(/\/+$/, '') || '/'
    if (path.startsWith('/admin') || (target.pathname === base.pathname && target.hash)) return null
    if (path === '/knowledge-base' && /^#[a-z0-9-]{1,200}$/.test(target.hash)) return `${path}${target.hash}`
    return path
  } catch { return null }
}

/** One count per deliberate link activation on the homepage, including new-tab opens. */
export function startHubLinkTracking() {
  const record = (event: MouseEvent) => {
    if (event.type === 'auxclick' && event.button !== 1) return
    // Aggregate per-day totals only, like anonymous page views: no visit or visitor is saved, so no acceptance is needed.
    if (isLikelyBot(navigator.userAgent, navigator.webdriver)) return
    if (new URLSearchParams(location.search).has('preview')) return
    try { if (window.parent !== window && /\/admin\/?$/.test(window.parent.location.pathname)) return } catch { /* Cross-origin parent. */ }
    const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null
    if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute('download')) return
    // These links already have dedicated recorders and rows; do not count twice.
    if (anchor.matches('.ig,.soc,.tile--instagram')) return
    const destination = hubLinkDestination(anchor.href, location.href)
    if (!destination || destination.length > 500) return
    const title = (anchor.querySelector('h2,h3,h4')?.textContent || anchor.getAttribute('aria-label') || anchor.textContent || destination).trim().replace(/\s+/g, ' ').slice(0, 250)
    // Keep delivery alive when a native link leaves this document. This public
    // counter needs only the publishable key, never the reader's session.
    void fetch(`${import.meta.env['VITE_SUPABASE_URL']}/rest/v1/rpc/record_hub_link_open`, {
      method: 'POST', keepalive: true,
      headers: { 'Content-Type': 'application/json', apikey: import.meta.env['VITE_SUPABASE_PUBLISHABLE_KEY'] },
      body: JSON.stringify({ _destination: destination, _title: title || destination, _agent: navigator.userAgent, _automated: navigator.webdriver === true }),
    }).catch(() => {})
  }
  // Capture phase: an in-app link changes the page while its click is still bubbling,
  // which stops this tracker before a bubble-phase listener on the document would run.
  document.addEventListener('click', record, true)
  document.addEventListener('auxclick', record, true)
  return () => { document.removeEventListener('click', record, true); document.removeEventListener('auxclick', record, true) }
}