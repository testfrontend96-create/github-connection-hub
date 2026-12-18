import { expect, it } from 'bun:test'
import { featureChooserFromParams, featureChooserParams } from '../src/admin/featureChooser'

it('opens every feature picker in its own navigation state', () => {
  for (const slot of ['lead', 'blog', 'podcast', 'social']) {
    expect(featureChooserFromParams(featureChooserParams(new URLSearchParams(), slot))).toBe(slot)
  }
})

it('returns to Hub when the picker parameter is removed, preserving other parameters', () => {
  const hub = new URLSearchParams('view=panel')
  const picker = featureChooserParams(hub, 'blog')
  const back = featureChooserParams(picker, null)
  expect(back.toString()).toBe(hub.toString())
  expect(featureChooserFromParams(back)).toBeNull()
})

it('does not treat unknown feature values as a picker', () => {
  expect(featureChooserFromParams(new URLSearchParams('feature=unknown'))).toBeNull()
})