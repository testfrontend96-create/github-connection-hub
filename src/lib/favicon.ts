import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { hubPath } from './hubAddress'

export const BRAND_FAVICON = '/favicon.webp'
export const PODCAST_FAVICON = '/favicon-podcast.webp'

// Only the Podcast pages carry the podcast site's mark in the browser tab;
// every other page keeps the Biohackers World logo.
export function faviconFor(pathname: string): string {
  return pathname === '/podcast' || pathname.startsWith('/podcast/')
    ? PODCAST_FAVICON
    : BRAND_FAVICON
}

export function useFavicon() {
  const { pathname } = useLocation()
  useEffect(() => {
    const href = hubPath(faviconFor(pathname))
    let link = document.querySelector<HTMLLinkElement>("link[rel='icon']")
    if (!link) {
      link = document.createElement('link')
      link.rel = 'icon'
      document.head.appendChild(link)
    }
    if (link.href !== new URL(href, window.location.origin).href) {
      link.type = 'image/webp'
      link.href = href
    }
  }, [pathname])
}
