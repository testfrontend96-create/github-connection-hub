import { expect, test } from 'bun:test'
import { KIND_DEFS, toggleChip } from '../src/admin/schemas'

test('article Hub topics replace the previous selection with exactly one topic', () => {
  const field = KIND_DEFS.find(def => def.kind === 'article')?.fields.find(field => field.k === 'topics')
  if (field?.type !== 'chips') throw new Error('Missing article topic selector')
  expect(field.single).toBe(true)
  expect(toggleChip(['hormones'], 'sleep', field.single)).toEqual(['sleep'])
  expect(toggleChip(['hormones', 'sleep'], 'nutrition', field.single)).toEqual(['nutrition'])
})

test('article topics may be cleared for articles without a suitable topic', () => {
  expect(toggleChip(['sleep'], 'sleep', true)).toEqual([])
})

test('Knowledge Base mentions still allow multiple selections', () => {
  const field = KIND_DEFS.find(def => def.kind === 'article')?.fields.find(field => field.k === 'entities')
  if (field?.type !== 'chips') throw new Error('Missing article mentions selector')
  expect(field.single).not.toBe(true)
  expect(toggleChip(['magnesium'], 'collagen', field.single)).toEqual(['magnesium', 'collagen'])
})