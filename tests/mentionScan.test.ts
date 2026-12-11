import { expect, test } from 'bun:test'
import { MIN_SCAN_WORDS, articleWordCount, mergeMentions, scanDue, scanMentions } from '../src/lib/mentionScan'

const entries = [
  { slug: 'cortisol', name: 'Cortisol', aka: ['Stress hormone'] },
  { slug: 'intermittent-fasting', name: 'Intermittent Fasting', aka: ['IF'] },
  { slug: 'probiotics', name: 'Probiotics' },
  { slug: 'magnesium', name: 'Magnesium', aka: ['Mg'] },
]

test('no automatic scan below the typical article length', () => {
  expect(scanDue(MIN_SCAN_WORDS - 1, null)).toBe(false)
  expect(scanDue(MIN_SCAN_WORDS, null)).toBe(true)
})

test('an already scanned article is not re-scanned after a small edit', () => {
  expect(scanDue(1040, 1000)).toBe(false)
  expect(scanDue(960, 1000)).toBe(false)
})

test('a significant change in length triggers a new scan', () => {
  expect(scanDue(1200, 1000)).toBe(true)
  expect(scanDue(790, 1000)).toBe(true)
  expect(scanDue(400, 300)).toBe(true)
})

test('a scan never removes an editor pick or re-adds a removed entry', () => {
  expect(mergeMentions(['magnesium'], ['cortisol', 'probiotics'], ['probiotics'])).toEqual({ next: ['magnesium', 'cortisol'], added: ['cortisol'] })
  expect(mergeMentions(['magnesium'], [], [])).toEqual({ next: ['magnesium'], added: [] })
})

test('finds entries named in headings or repeatedly in the text, most relevant first', () => {
  const article = { title: 'Gut health basics', detail: { blocks: [
    { t: 'h2', text: 'Why cortisol matters' },
    { t: 'p', text: 'A probiotic helps. Probiotics vary, and one probiotic is not like another. Take 200 mg if you like.' },
    { t: 'p', text: 'Magnesium is mentioned once.' },
  ] } }
  expect(scanMentions(article, entries)).toEqual(['cortisol', 'probiotics'])
})

test('counts the words of the body, opening paragraph and highlights', () => {
  expect(articleWordCount({ title: 'Ignored title', detail: { intro: 'one two', highlights: ['three'], blocks: [{ t: 'p', text: 'four five [six](https://example.com)' }, { t: 'img', text: 'not counted' }] } })).toBe(6)
})
