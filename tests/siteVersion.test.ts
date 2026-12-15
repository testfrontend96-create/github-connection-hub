import { describe, expect, it } from 'bun:test'
import { isNewerBuild, moduleScripts } from '../src/lib/siteVersion'
import { PAGE_RECHECK_MS } from '../src/lib/remote'

const page = (file: string) => `<html><head><script type="module" crossorigin src="/assets/${file}"></script></head></html>`

describe('new site version', () => {
  it('reads the scripts a published page starts', () => {
    expect(moduleScripts(page('index-abc.js'))).toEqual(['index-abc.js'])
  })
  it('keeps the open tab when the published version is the one running', () => {
    expect(isNewerBuild(['index-abc.js'], page('index-abc.js'))).toBe(false)
  })
  it('notices a newer published version', () => {
    expect(isNewerBuild(['index-abc.js'], page('index-xyz.js'))).toBe(true)
  })
  it('never reloads on a page it cannot read', () => {
    expect(isNewerBuild(['index-abc.js'], '<html></html>')).toBe(false)
  })
})

describe('checking for new content while browsing', () => {
  it('checks at most once a minute when switching pages', () => {
    expect(PAGE_RECHECK_MS).toBe(60 * 1000)
  })
})
