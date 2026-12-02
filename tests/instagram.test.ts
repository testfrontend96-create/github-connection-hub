import { describe, expect, it } from 'bun:test'
import instagram from '../src/data/instagram.json'

describe('Instagram account source', () => {
  it('uses the requested media account for the feed and Follow destination', () => {
    expect(instagram.account.handle).toBe('biohackers.world.media')
    expect(instagram.account.url).toBe('https://www.instagram.com/biohackers.world.media/')
  })
})