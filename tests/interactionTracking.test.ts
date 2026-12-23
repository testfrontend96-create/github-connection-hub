import { describe, expect, mock, test } from 'bun:test'

const rpc = mock(() => Promise.resolve({ error: null }))
mock.module('../src/integrations/supabase/client', () => ({ supabase: { rpc } }))
const { trackFaqOpen } = await import('../src/lib/faqTracking')
const { trackInstagramOpen } = await import('../src/lib/instagramTracking')
const { trackSocialOpen } = await import('../src/lib/socialTracking')

const storage = new Map<string, string>()
Object.defineProperty(globalThis, 'location', { configurable: true, value: { pathname: '/', search: '' } })
const browserWindow = { parent: null as unknown }
browserWindow.parent = browserWindow
Object.defineProperty(globalThis, 'window', { configurable: true, value: browserWindow })
Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: {
  getItem: (key: string) => storage.get(key) || null,
  setItem: (key: string, value: string) => storage.set(key, value),
} })

describe('Interaction saves without a browser automation indicator', () => {
  for (const [name, track, rpcName] of [
    ['FAQ', () => trackFaqOpen('What is biohacking?'), 'record_faq_open'],
    ['Instagram', () => trackInstagramOpen('Post123'), 'record_instagram_open'],
    ['social platform', () => trackSocialOpen('linkedin'), 'record_social_open'],
  ] as const) {
    test(`${name} sends an explicit false flag so the save matches its required parameters`, () => {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Mozilla/5.0 Chrome/131.0 Safari/537.36', webdriver: undefined } })
      rpc.mockClear()
      track()
      expect(rpc).toHaveBeenCalledTimes(1)
      expect(rpc.mock.calls[0][0]).toBe(rpcName)
      expect(rpc.mock.calls[0][1]._automated).toBe(false)
    })
    test(`${name} still excludes automated browsers`, () => {
      Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Mozilla/5.0 Chrome/131.0 Safari/537.36', webdriver: true } })
      rpc.mockClear()
      track()
      expect(rpc).not.toHaveBeenCalled()
    })
  }
})
