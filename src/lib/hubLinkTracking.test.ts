import { afterEach, describe, expect, it, vi } from 'vitest'
const mocks = vi.hoisted(() => ({ rpc: vi.fn().mockResolvedValue({}) }))
import { hubLinkDestination, startHubLinkTracking } from './hubLinkTracking'
vi.stubGlobal('fetch', mocks.rpc)

afterEach(() => { mocks.rpc.mockClear(); document.body.innerHTML = ''; vi.restoreAllMocks() })
describe('Hub homepage link tracking', () => {
  it('normalizes mounted destinations and removes query and fragment data', () => {
    expect(hubLinkDestination('/hub/articles/story?email=private#part', 'https://www.biohackers.world/hub')).toBe('/articles/story')
    expect(hubLinkDestination('https://example.org/page?token=private', 'https://www.biohackers.world/hub')).toBe('https://example.org/page')
    expect(hubLinkDestination('#topics', 'https://www.biohackers.world/hub')).toBeNull()
    expect(hubLinkDestination('/hub/admin', 'https://www.biohackers.world/hub')).toBeNull()
    expect(hubLinkDestination('/events', 'https://www.biohackers.world/hub')).toBe('https://www.biohackers.world/events')
    expect(hubLinkDestination('/hub/knowledge-base?type=howto#how-to-sleep-better', 'https://www.biohackers.world/hub')).toBe('/knowledge-base#how-to-sleep-better')
    expect(hubLinkDestination('mailto:person@example.org', 'https://www.biohackers.world/hub')).toBeNull()
  })
  it('records regular and middle-click opens but does not duplicate dedicated social links', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Chrome/130')
    document.body.innerHTML = '<a href="/articles/story"><h3>Story</h3></a><a href="/podcast/show">Show</a><a class="ig" href="https://instagram.com/p/post">Post</a>'
    const stop = startHubLinkTracking()
    document.addEventListener('click', event => event.preventDefault(), { once: true })
    const anchors = document.querySelectorAll('a')
    anchors[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    anchors[1]!.dispatchEvent(new MouseEvent('auxclick', { bubbles: true, button: 1 }))
    anchors[2]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(mocks.rpc).toHaveBeenCalledTimes(2)
    expect(mocks.rpc).toHaveBeenCalledWith(expect.stringContaining('/rest/v1/rpc/record_hub_link_open'), expect.objectContaining({ keepalive: true }))
    expect(JSON.parse(mocks.rpc.mock.calls[0]?.[1].body)).toMatchObject({ _destination: '/articles/story', _title: 'Story' })
    stop()
    document.addEventListener('click', event => event.preventDefault(), { once: true })
    anchors[0]!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(mocks.rpc).toHaveBeenCalledTimes(2)
  })
  it('counts opens without a saved privacy answer, but never for bots', () => {
    document.body.innerHTML = '<a href="/blog">Blog</a>'
    const stop = startHubLinkTracking()
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Chrome/130')
    document.addEventListener('click', event => event.preventDefault(), { once: true })
    document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(mocks.rpc).toHaveBeenCalledTimes(1)
    const sent = JSON.parse(mocks.rpc.mock.calls[0]?.[1].body)
    expect(Object.keys(sent).sort()).toEqual(['_agent', '_automated', '_destination', '_title'])
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Googlebot')
    document.addEventListener('click', event => event.preventDefault(), { once: true })
    document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(mocks.rpc).toHaveBeenCalledTimes(1)
    stop()
  })
  it('counts an in-app link whose click leaves the homepage before it finishes bubbling', () => {
    vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 Chrome/130')
    document.body.innerHTML = '<div id="app"><a href="/articles/story"><h3>Story</h3></a></div>'
    const stop = startHubLinkTracking()
    // The app's own link handler navigates away, which stops homepage tracking mid-click.
    document.getElementById('app')!.addEventListener('click', event => { event.preventDefault(); stop() })
    document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(mocks.rpc).toHaveBeenCalledTimes(1)
  })
})
