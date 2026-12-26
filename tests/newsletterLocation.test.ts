import { expect, it } from 'bun:test'
import { embeddedNewsletterLocation, newsletterEntry } from '../src/lib/newsletterLocation'

it('captures the top and bottom form separately without losing signup fields or page', () => {
  const fields = { email: 'reader@example.com', firstName: 'Reader', phone: '123' }
  for (const formLocation of ['Top of article', 'Bottom of article']) {
    expect(newsletterEntry(fields, '/articles/example', formLocation)).toEqual({ ...fields, source: '/articles/example', formLocation })
  }
})

it('identifies each embedded form by section and its order in the article', () => {
  const blocks = [{ t: 'h2', text: 'Getting started' }, { t: 'newsletter' }, { t: 'h3', text: 'Next steps' }, { t: 'newsletter' }, { t: 'newsletter' }]
  expect(embeddedNewsletterLocation(blocks, 1)).toBe('In article — Getting started (form 1)')
  expect(embeddedNewsletterLocation(blocks, 3)).toBe('In article — Next steps (form 2)')
  expect(embeddedNewsletterLocation(blocks, 4)).toBe('In article — Next steps (form 3)')
})

it('identifies embedded forms before the first section without inventing a heading', () => {
  expect(embeddedNewsletterLocation([{ t: 'newsletter' }], 0)).toBe('In article (form 1)')
})