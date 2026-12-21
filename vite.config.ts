import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { HUB_MOUNTS } from './src/lib/hubAddress'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'hub-document-base',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ({ html: html.replace('href="/favicon.webp"', 'href="./favicon.webp"'), tags: [{
        tag: 'script',
        injectTo: 'head-prepend',
        children: `(() => { const path = location.pathname; const mount = ${JSON.stringify(HUB_MOUNTS)}.find((m) => path === m || path.startsWith(m + '/')); const base = document.createElement('base'); base.href = mount ? mount + '/' : '/'; document.head.prepend(base); })();`,
      }] }),
    },
  }, {
    // The page code is requested only after the start-up script has downloaded and
    // run, and the Admin code only after that. Asking for both while the document
    // is still being read lets them download side by side. A preload fetches the
    // code without running it, so saved content is still merged before it starts.
    name: 'hub-early-page-code',
    transformIndexHtml: {
      order: 'post',
      handler: (_html, ctx) => {
        const files = (source: string) => {
          const chunk = Object.values(ctx.bundle ?? {}).find((c) => c.type === 'chunk' && c.isDynamicEntry && (c.facadeModuleId ? c.facadeModuleId.endsWith(source) : c.moduleIds.some((id) => id.endsWith(source)))) as any
          if (!chunk) return []
          return [['modulepreload', chunk.fileName, ''], ...[...(chunk.viteMetadata?.importedCss ?? [])].map((css) => ['preload', css, 'style'])]
        }
        const app = files('/src/App.tsx')
        const admin = files('/src/admin/Admin.tsx')
        if (!app.length) return []
        return [{
          tag: 'script',
          injectTo: 'head',
          children: `(() => { const add = (f) => { const l = document.createElement('link'); l.rel = f[0]; if (f[2]) l.as = f[2]; l.crossOrigin = ''; l.href = './' + f[1]; document.head.appendChild(l); }; ${JSON.stringify(app)}.forEach(add); if (/\\/admin(\\/|$)/.test(location.pathname)) ${JSON.stringify(admin)}.forEach(add); })();`,
        }]
      },
    },
  }],
  server: { port: 5190 },
})
