// Notices when a newer version of the site itself has been published while a
// tab stayed open. Built-in content ships inside the site's code, so it cannot
// be swapped in place: the visitor's next link loads the new version in full.
import { hubPath } from './hubAddress'

const fileName = (src: string) => src.split(/[?#]/, 1)[0]?.split('/').pop() || ''

/** File names of the module scripts a page document starts. */
export function moduleScripts(html: string): string[] {
  return [...html.matchAll(/<script\b[^>]*>/gi)]
    .map((m) => m[0])
    .filter((tag) => /\btype=["']module["']/i.test(tag))
    .map((tag) => fileName(tag.match(/\bsrc=["']([^"']+)["']/i)?.[1] || ''))
    .filter(Boolean)
}

/** True when the published page no longer starts any script this tab is running. */
export const isNewerBuild = (running: string[], publishedHtml: string) => {
  const published = moduleScripts(publishedHtml)
  return running.length > 0 && published.length > 0 && !published.some((name) => running.includes(name))
}

let waiting = false

export async function checkSiteVersion() {
  if (waiting || import.meta.env.DEV || typeof document === 'undefined') return
  try {
    const running = [...document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')].map((s) => fileName(s.src)).filter(Boolean)
    const res = await fetch(hubPath('/'), { cache: 'no-store' })
    if (res.ok && isNewerBuild(running, await res.text())) waiting = true
  } catch { /* offline: keep the open version */ }
}

/** True once a newer published version is waiting for the visitor's next link. */
export const newSiteVersionReady = () => waiting
