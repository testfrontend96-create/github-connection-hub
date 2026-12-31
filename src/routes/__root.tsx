import { useEffect, type ReactNode } from 'react'
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query'
import { HeadContent, Outlet, Scripts, createRootRouteWithContext, useRouter, type ErrorComponentProps } from '@tanstack/react-router'
import hubCss from '../hub.css?url'
import overridesCss from '../overrides.css?url'
import { ADMIN_RETURN_KEY, hubBase, hubPath } from '../lib/hubAddress'
import { applyRootData, loadRootData } from '../lib/hubContent'
import { loadServerContent, startLiveContent } from '../lib/remote'
import { newSiteVersionReady } from '../lib/siteVersion'
import { supabase } from '../integrations/supabase/client'
import { reportLovableError } from '../lib/lovable-error-reporting'
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from '../lib/seo'
import { CONSENT_DEFAULTS_SCRIPT, HUB_ASSET_SCRIPT, LEGACY_HOST_REDIRECT_SCRIPT, SITE_JSON_LD } from '../lib/headScripts'

// Where pictures uploaded in Admin are served from (the homepage's main picture is often one).
const UPLOAD_ORIGIN: string = import.meta.env['VITE_SUPABASE_URL'] || ''

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  // Admin edits and the live podcast feed are in place before any page checks or draws its content.
  beforeLoad: async ({ location }) => {
    if (typeof window !== 'undefined') return { requestContent: undefined }
    const full = /^\/admin(\/|$)/.test(location.pathname)
    const requestContent = await loadServerContent(undefined, full)
    if (!full) applyRootData({ content: requestContent, seed: 0 })
    return { requestContent }
  },
  loader: ({ location, context }) => loadRootData(/^\/admin(\/|$)/.test(location.pathname), context.requestContent),
  // The browser keeps what the server sent; newer content arrives through the background refresh.
  staleTime: Infinity,
  head: ({ loaderData }) => {
    applyRootData(loaderData)
    return {
      meta: [
        { charSet: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1.0' },
        // Defaults; each page's own head replaces them.
        { title: DEFAULT_TITLE },
        { name: 'description', content: DEFAULT_DESCRIPTION },
      ],
      links: [
        { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
        { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossOrigin: 'anonymous' },
        { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap' },
        // Picture hosts: plain connections, since pictures are fetched without credentials mode.
        { rel: 'preconnect', href: 'https://images.weserv.nl' },
        ...(UPLOAD_ORIGIN ? [{ rel: 'preconnect', href: UPLOAD_ORIGIN }] : []),
        { rel: 'stylesheet', href: hubPath(hubCss) },
        { rel: 'stylesheet', href: hubPath(overridesCss) },
      ],
      scripts: [
        { children: CONSENT_DEFAULTS_SCRIPT },
        { type: 'application/ld+json', children: SITE_JSON_LD },
        { children: LEGACY_HOST_REDIRECT_SCRIPT },
      ],
    }
  },
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: RootNotFound,
  errorComponent: RootError,
})

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Relative addresses resolve from the mount, as they did before pages were server-drawn. */}
        <script dangerouslySetInnerHTML={{ __html: HUB_ASSET_SCRIPT }} />
        <base href={`${hubBase()}/`} />
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  )
}

// After a new deploy, an already-open tab may ask for page code files that no
// longer exist. Reload once to pick up the fresh version instead of a blank screen.
const RELOAD_KEY = 'hub-chunk-reload'
function reloadOnce() {
  if (sessionStorage.getItem(RELOAD_KEY)) return false
  sessionStorage.setItem(RELOAD_KEY, '1')
  window.location.reload()
  return true
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext()
  const router = useRouter()
  applyRootData(Route.useLoaderData())

  // ported from main.tsx
  useEffect(() => {
    startLiveContent()
    const onPreloadError = (e: Event) => { if (reloadOnce()) e.preventDefault() }
    window.addEventListener('vite:preloadError', onPreloadError)
    const clearReload = window.setTimeout(() => sessionStorage.removeItem(RELOAD_KEY), 10000)

    // Newly published content appears on the open page by itself (liveContent.ts).
    // Only a newer version of the site's own code needs a full load, taken on the
    // visitor's next link so it feels like an ordinary page switch. Audio playback
    // and the editor's unsaved work are never interrupted.
    const onClick = (e: MouseEvent) => {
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
    }
    document.addEventListener('click', onClick, true)

    // OAuth returns to the public Hub root; restore the editor only after auth hydrates.
    if (sessionStorage.getItem(ADMIN_RETURN_KEY) === hubPath('/admin')) {
      void supabase.auth.getSession().then(({ data }) => {
        if (!data.session) return
        sessionStorage.removeItem(ADMIN_RETURN_KEY)
        void router.navigate({ to: '/admin', replace: true })
      })
    }
    return () => {
      window.removeEventListener('vite:preloadError', onPreloadError)
      window.clearTimeout(clearReload)
      document.removeEventListener('click', onClick, true)
    }
  }, [router])

  return (
    <QueryClientProvider client={queryClient}>
      <div id="root">
        <Outlet />
      </div>
    </QueryClientProvider>
  )
}

function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main id="main" style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 24, textAlign: 'center' }}>
      <div>
        <h1 style={{ margin: 0 }}>{title}</h1>
        {children}
      </div>
    </main>
  )
}

function RootNotFound() {
  return (
    <Notice title="404">
      <p>That page isn&apos;t in the Hub.</p>
      <p style={{ marginTop: 18 }}><a className="btn btn--green" href={hubPath('/')}>Back to the Biohacking Hub</a></p>
    </Notice>
  )
}

function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  useEffect(() => {
    console.error(error)
    reportLovableError(error, { boundary: 'tanstack_root_error_component' })
  }, [error])
  return (
    <Notice title="This page didn't load">
      <p>Something went wrong on our side. Please try again.</p>
      <p style={{ marginTop: 18, display: 'flex', gap: 12, justifyContent: 'center' }}>
        <button type="button" className="btn btn--green" onClick={() => { void router.invalidate(); reset() }}>Try again</button>
        <a className="btn" href={hubPath('/')}>Go home</a>
      </p>
    </Notice>
  )
}
