import { Suspense, lazy } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { DEFAULT_DESCRIPTION, DEFAULT_TITLE } from '../lib/seo'
import { BRAND_FAVICON } from '../lib/favicon'
import { hubPath } from '../lib/hubAddress'
import adminCss from '../admin/admin.css?url'
import { ensureFullContent } from '../lib/remote'
import { listsAreSlim, rebuildContent } from '../lib/data'

// The editor is browser-only: it is never drawn on the server and its code loads on demand.
const Admin = lazy(() => import('../admin/Admin'))

export const Route = createFileRoute('/admin')({
  ssr: false,
  // Reached from a public page, the editor waits for the full content: pages start
  // from a light copy, and saving from that would cut item text short.
  beforeLoad: async () => {
    await ensureFullContent()
    if (listsAreSlim()) rebuildContent()
  },
  head: () => ({
    meta: [
      { title: DEFAULT_TITLE },
      { name: 'description', content: DEFAULT_DESCRIPTION },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
    links: [
      { rel: 'icon', type: 'image/webp', href: hubPath(BRAND_FAVICON) },
      { rel: 'stylesheet', href: hubPath(adminCss) },
    ],
  }),
  pendingComponent: AdminLoading,
  component: AdminPage,
})

function AdminLoading() {
  return (
    <main className="adm adm-center" role="status" aria-live="polite">
      <div className="adm-access">
        <span className="adm-example-spinner" aria-hidden="true" />
        <h1>Loading administration…</h1>
        <p>One moment.</p>
      </div>
    </main>
  )
}

// Admin reads its own sub-address, so one mounted editor serves /admin and everything below it.
function AdminPage() {
  return <Suspense fallback={<AdminLoading />}><Admin /></Suspense>
}
