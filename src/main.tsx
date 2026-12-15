import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { loadRemote } from './lib/remote'
import { newSiteVersionReady } from './lib/siteVersion'
import { supabase } from './integrations/supabase/client'
import { ADMIN_RETURN_KEY, hubBase, hubPath } from './lib/hubAddress'
import './hub.css'
import './overrides.css'

// Admin edits are fetched before the content modules evaluate, so every page
// reads one merged, synchronous data set (built-in content if Cloud is unreachable).
// After a new deploy, an already-open tab may ask for page code files that no
// longer exist. Reload once to pick up the fresh version instead of a blank screen.
const RELOAD_KEY = 'hub-chunk-reload'
function reloadOnce() {
  if (sessionStorage.getItem(RELOAD_KEY)) return false
  sessionStorage.setItem(RELOAD_KEY, '1')
  window.location.reload()
  return true
}
window.addEventListener('vite:preloadError', (e) => {
  if (reloadOnce()) e.preventDefault()
})

// Newly published content appears on the open page by itself (liveContent.ts).
// Only a newer version of the site's own code needs a full load, taken on the
// visitor's next link so it feels like an ordinary page switch. Audio playback
// and the editor's unsaved work are never interrupted.
document.addEventListener('click', (e) => {
  if (!newSiteVersionReady() || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
  const link = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
  if (!link || (link.target && link.target !== '_self') || link.hasAttribute('download')) return
  const url = new URL(link.href, window.location.href)
  if (url.origin !== window.location.origin) return
  if (url.pathname === window.location.pathname && url.search === window.location.search) return
  const admin = hubPath('/admin')
  if (window.location.pathname.startsWith(admin) || url.pathname.startsWith(admin)) return
  if (document.documentElement.hasAttribute('data-audio-playing')) return
  e.preventDefault()
  window.location.assign(url.href)
}, true)

loadRemote().then(async () => {
  // OAuth returns to the public Hub root; restore the editor only after auth hydrates.
  if (sessionStorage.getItem(ADMIN_RETURN_KEY) === hubPath('/admin')) {
    const { data } = await supabase.auth.getSession()
    if (data.session) {
      sessionStorage.removeItem(ADMIN_RETURN_KEY)
      window.history.replaceState(null, '', hubPath('/admin'))
    }
  }
  let App: React.ComponentType
  try {
    App = (await import('./App')).default
  } catch (err) {
    if (reloadOnce()) return
    throw err
  }
  window.setTimeout(() => sessionStorage.removeItem(RELOAD_KEY), 10000)
  const root = document.getElementById('root')
  if (!root) return
  createRoot(root).render(
    <React.StrictMode>
      <BrowserRouter basename={hubBase() || '/'}>
        <App />
      </BrowserRouter>
    </React.StrictMode>,
  )
})
