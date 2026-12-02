import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { HUB_PATH } from './src/lib/hubAddress'

export default defineConfig({
  base: './',
  plugins: [react(), {
    name: 'hub-document-base',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => ({ html: html.replace('href="/favicon.webp"', 'href="./favicon.webp"'), tags: [{
        tag: 'script',
        injectTo: 'head-prepend',
        children: `(() => { const path = location.pathname; const mount = ${JSON.stringify(HUB_PATH)}; const base = document.createElement('base'); base.href = (path === mount || path.startsWith(mount + '/')) ? mount + '/' : '/'; document.head.prepend(base); })();`,
      }] }),
    },
  }],
  server: { port: 5190 },
})
