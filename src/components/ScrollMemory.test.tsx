import { cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ScrollMemory } from './ScrollMemory'
import { savePageScroll } from '../lib/pageScroll'

const mock = vi.hoisted(() => ({
  state: {
    location: { pathname: '/', searchStr: '', state: { __TSR_key: 'home' } },
    resolvedLocation: { pathname: '/', searchStr: '', state: { __TSR_key: 'home' } },
  },
  navigation: 'PUSH',
}))
vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (state: typeof mock.state) => unknown }) => select(mock.state),
}))
vi.mock('../lib/hubRouter', () => ({ getNavigationType: () => mock.navigation }))

beforeEach(() => {
  sessionStorage.clear()
  mock.navigation = 'PUSH'
  mock.state.location = { pathname: '/', searchStr: '', state: { __TSR_key: 'home' } }
  mock.state.resolvedLocation = mock.state.location
  vi.spyOn(window, 'scrollTo')
  vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1)
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
})
afterEach(() => { cleanup(); vi.restoreAllMocks() })

describe('Public navigation scroll timing', () => {
  it('keeps the Hub still until the clicked destination has rendered', () => {
    mock.navigation = 'POP'
    const view = render(<ScrollMemory />)
    vi.mocked(window.scrollTo).mockClear()
    mock.navigation = 'PUSH'
    mock.state.location = { pathname: '/biohackers', searchStr: '', state: { __TSR_key: 'profiles' } }
    view.rerender(<ScrollMemory />)
    expect(window.scrollTo).not.toHaveBeenCalled()
    mock.state.resolvedLocation = mock.state.location
    view.rerender(<ScrollMemory />)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' })
  })

  it('restores the saved position after Back has displayed the previous page', () => {
    mock.navigation = 'POP'
    mock.state.location = { pathname: '/biohackers', searchStr: '', state: { __TSR_key: 'profiles' } }
    mock.state.resolvedLocation = mock.state.location
    savePageScroll(sessionStorage, 'home', 4400)
    const view = render(<ScrollMemory />)
    vi.mocked(window.scrollTo).mockClear()
    mock.state.location = { pathname: '/', searchStr: '', state: { __TSR_key: 'home' } }
    view.rerender(<ScrollMemory />)
    expect(window.scrollTo).not.toHaveBeenCalled()
    mock.state.resolvedLocation = mock.state.location
    view.rerender(<ScrollMemory />)
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 4400, behavior: 'instant' })
  })
})