import { describe, expect, test } from 'bun:test'
import { agentBotReason, clientAddress, parseView, visitorToken } from '../supabase/functions/record-view/rules'
import { viewRecord } from '../src/lib/viewRecorder'

const chrome = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'

describe('Server-side bot check', () => {
  test('people on ordinary and in-app browsers are not bots', () => {
    expect(agentBotReason(chrome, false, 'en-US,en;q=0.9')).toBeNull()
    expect(agentBotReason(iphone, false, 'en-US')).toBeNull()
    expect(agentBotReason(`${iphone} Instagram 361.0.0.35.82`, false, 'en-US')).toBeNull()
    expect(agentBotReason(`${iphone} LinkedInApp/9.30`, false, 'en-US')).toBeNull()
  })
  test('search, AI and link-preview crawlers are known bots', () => {
    for (const agent of [
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.2; +https://openai.com/gptbot',
      'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot',
      'Mozilla/5.0 (compatible; OAI-SearchBot/1.0; +https://openai.com/searchbot)',
      'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
      'Mozilla/5.0 (compatible; Perplexity-User/1.0)',
      'Mozilla/5.0 (compatible; ClaudeBot/1.0; +claudebot@anthropic.com)',
      'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
      'LinkedInBot/1.0 (compatible; Mozilla/5.0)',
      'Mozilla/5.0 (compatible; AhrefsBot/7.0; +http://ahrefs.com/robot/)',
      'Mozilla/5.0 (Linux; Android 11) Chrome/131.0 Mobile Safari/537.36 Chrome-Lighthouse',
    ]) expect(agentBotReason(agent, false, 'en-US')).toBe('known_bot')
  })
  test('scripted browsers and bare requests are automation', () => {
    expect(agentBotReason(chrome.replace('Chrome/', 'HeadlessChrome/'), false, 'en-US')).toBe('automation')
    expect(agentBotReason('python-requests/2.32', false, 'en-US')).toBe('automation')
    expect(agentBotReason(chrome, true, 'en-US')).toBe('automation')
    expect(agentBotReason('', false, 'en-US')).toBe('automation')
    expect(agentBotReason(chrome, false, null)).toBe('automation')
  })
  test('only well-formed views are accepted', () => {
    const good = { kind: 'episode', slug: 'a-b-1', source: 'direct', referrer: '', visit: '3f2b8c1e-5d4a-4c6b-9e7f-1a2b3c4d5e6f' }
    expect(parseView(good)).toEqual({ view: { ...good, automated: false, agent: '' } })
    expect(parseView({ ...good, visit: undefined, automated: true, agent: chrome })).toEqual({ view: { ...good, visit: null, automated: true, agent: chrome } })
    expect(parseView({ ...good, agent: 'x'.repeat(1001) })).toEqual({ error: 'agent' })
    expect(parseView({ ...good, kind: 'admin' })).toEqual({ error: 'kind' })
    expect(parseView({ ...good, slug: '../x' })).toEqual({ error: 'slug' })
    expect(parseView({ ...good, source: 'bot' })).toEqual({ error: 'source' })
    expect(parseView({ ...good, visit: 'nope' })).toEqual({ error: 'visit' })
    expect(parseView({ ...good, referrer: 'x'.repeat(501) })).toEqual({ error: 'referrer' })
    expect(parseView(null)).toEqual({ error: 'kind' })
  })
  test('the visitor token is anonymous, stable within a day and different the next', async () => {
    expect(clientAddress('203.0.113.7, 10.0.0.1')).toBe('203.0.113.7')
    expect(clientAddress('198.51.100.4', '203.0.113.7, 10.0.0.1')).toBe('198.51.100.4')
    expect(clientAddress(null, '203.0.113.7, 10.0.0.1')).toBe('203.0.113.7')
    const today = await visitorToken('secret', '2026-12-23', '203.0.113.7', chrome)
    expect(today).toMatch(/^[0-9a-f]{32}$/)
    expect(today).not.toContain('203')
    expect(await visitorToken('secret', '2026-12-23', '203.0.113.7', chrome)).toBe(today)
    expect(await visitorToken('secret', '2026-12-24', '203.0.113.7', chrome)).not.toBe(today)
    expect(await visitorToken('secret', '2026-12-23', '', chrome)).toBeNull()
  })
})

describe('View sent by the browser', () => {
  test('carries the visit id and an explicit automation flag', () => {
    expect(viewRecord('article', 'sleep', { source: 'search', referrer: 'google.com' }, 'v1', undefined, chrome))
      .toEqual({ kind: 'article', slug: 'sleep', source: 'search', referrer: 'google.com', visit: 'v1', automated: false, agent: chrome })
    expect(viewRecord('page', 'home', { source: 'direct', referrer: '' }, '', true))
      .toEqual({ kind: 'page', slug: 'home', source: 'direct', referrer: '', visit: null, automated: true, agent: '' })
  })
})
