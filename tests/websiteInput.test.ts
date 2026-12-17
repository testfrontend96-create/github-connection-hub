import { expect, it } from 'bun:test'
import { websiteAddress, websiteUrl } from '../src/lib/websiteInput'

it('adds the fixed HTTPS prefix to a domain and optional path', () => {
  expect(websiteUrl('company.com')).toBe('https://company.com')
  expect(websiteUrl('company.com/about')).toBe('https://company.com/about')
})

it('keeps a pasted protocol out of the editable address without duplicating it', () => {
  expect(websiteAddress('https://company.com/about')).toBe('company.com/about')
  expect(websiteUrl('http://company.com')).toBe('https://company.com')
  expect(websiteUrl('https://company.com')).toBe('https://company.com')
})

it('leaves an empty address empty so required validation still applies', () => {
  expect(websiteUrl('   ')).toBe('')
})