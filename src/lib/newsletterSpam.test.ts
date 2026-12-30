import { describe, expect, it } from 'vitest'
import { signupSpamReason } from './newsletterSpam'

describe('newsletter sign-up spam check', () => {
  it('accepts a normal address', () => {
    expect(signupSpamReason('reader@disroot.org')).toBeNull()
    expect(signupSpamReason('  Jane.Doe@gmail.com ')).toBeNull()
  })

  it('refuses placeholder test addresses', () => {
    expect(signupSpamReason('testing@example.com')).toBe('test-address')
    expect(signupSpamReason('a@mail.EXAMPLE.org')).toBe('test-address')
    expect(signupSpamReason('bot@site.test')).toBe('test-address')
    expect(signupSpamReason('bot@nothing.invalid')).toBe('test-address')
  })

  it('does not mistake real domains that merely contain those words', () => {
    expect(signupSpamReason('me@myexample.com')).toBeNull()
    expect(signupSpamReason('me@contest.io')).toBeNull()
  })

  it('refuses malformed addresses', () => {
    expect(signupSpamReason('not-an-email')).toBe('invalid')
    expect(signupSpamReason('a@b')).toBe('invalid')
  })

  it('flags a filled trap field even with a good address', () => {
    expect(signupSpamReason('reader@disroot.org', 'wUmrLVWz')).toBe('trap')
  })
})
