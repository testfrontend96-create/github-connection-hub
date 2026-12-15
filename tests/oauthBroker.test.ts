import { afterEach, describe, expect, it } from 'bun:test'
import { createLovableAuth } from '@lovable.dev/cloud-auth-js'
import { HUB_OAUTH_BROKER_URL, isTopLevelWindow, oauthBrokerFor } from '../src/lib/oauthBroker'
import { hubPath } from '../src/lib/hubAddress'

const g = globalThis as Record<string, unknown>
const saved = { window: g.window, navigator: Object.getOwnPropertyDescriptor(g, 'navigator') }
afterEach(() => {
  if (saved.window === undefined) delete g.window
  else g.window = saved.window
  if (saved.navigator) Object.defineProperty(g, 'navigator', saved.navigator)
})

/** A minimal browser window at `url`; framed windows get a different `top`. */
function fakeWindow(url: string, framed = false) {
  const { origin, pathname } = new URL(url)
  const win: Record<string, unknown> = { location: { origin, pathname, href: url } }
  win.self = win
  win.top = framed ? {} : win
  g.window = win
  Object.defineProperty(g, 'navigator', { value: { userAgent: 'Mozilla/5.0', maxTouchPoints: 0 }, configurable: true })
  return win as { location: { origin: string; pathname: string; href: string } }
}

describe('Admin Google sign-in broker', () => {
  it('uses the Lovable host broker for a top-level Hub under /hub or the transitional mount', () => {
    expect(HUB_OAUTH_BROKER_URL).toBe('https://biohacking-hub.lovable.app/~oauth/initiate')
    for (const path of ['/hub', '/hub/', '/hub/admin', '/hub/admin/articles', '/biohackinghub/admin']) {
      expect(oauthBrokerFor(path, true)).toBe(HUB_OAUTH_BROKER_URL)
    }
  })

  it('keeps the default flow on the standalone host and outside the mount', () => {
    for (const path of ['/', '/admin', '/admin/articles', '/hub-other/admin', '/hubs/admin']) {
      expect(oauthBrokerFor(path, true)).toBeNull()
    }
  })

  it('keeps the default flow inside a frame, even under the mount', () => {
    expect(oauthBrokerFor('/hub/admin', false)).toBeNull()
    expect(oauthBrokerFor('/admin', false)).toBeNull()
  })

  it('reads framing from the window, treating an unreadable parent as framed', () => {
    fakeWindow('https://www.biohackers.world/hub/admin')
    expect(isTopLevelWindow()).toBe(true)
    expect(oauthBrokerFor()).toBe(HUB_OAUTH_BROKER_URL)

    fakeWindow('https://www.biohackers.world/hub/admin', true)
    expect(isTopLevelWindow()).toBe(false)
    expect(oauthBrokerFor()).toBeNull()

    const win = fakeWindow('https://www.biohackers.world/hub/admin') as unknown as Record<string, unknown>
    Object.defineProperty(win, 'top', { get() { throw new Error('cross-origin') } })
    expect(isTopLevelWindow()).toBe(false)
    expect(oauthBrokerFor()).toBeNull()

    fakeWindow('https://biohacking-hub.lovable.app/admin')
    expect(oauthBrokerFor()).toBeNull()
  })

  it('starts OAuth on the Lovable host with the mounted Hub return address unchanged', async () => {
    const win = fakeWindow('https://preview.example.workers.dev/hub/admin')
    const redirect_uri = win.location.origin + hubPath('/', win.location.pathname)
    const r = await createLovableAuth({ oauthBrokerUrl: oauthBrokerFor()! }).signInWithOAuth('google', { redirect_uri })
    expect(r).toEqual({ error: null, redirected: true })
    const target = new URL(win.location.href)
    expect(target.origin + target.pathname).toBe(HUB_OAUTH_BROKER_URL)
    expect(target.searchParams.get('provider')).toBe('google')
    expect(target.searchParams.get('redirect_uri')).toBe('https://preview.example.workers.dev/hub/')
    expect(target.searchParams.get('state')).toMatch(/^[0-9a-f]{32}$/)
    expect([...target.searchParams.keys()].sort()).toEqual(['provider', 'redirect_uri', 'state'])
  })

  it('the SDK default stays the relative broker used by the standalone host', async () => {
    const win = fakeWindow('https://biohacking-hub.lovable.app/admin')
    await createLovableAuth().signInWithOAuth('google', { redirect_uri: win.location.origin + hubPath('/', '/admin') })
    expect(win.location.href.startsWith('/~oauth/initiate?')).toBe(true)
    expect(new URLSearchParams(win.location.href.split('?')[1]).get('redirect_uri')).toBe('https://biohacking-hub.lovable.app/')
  })
})
