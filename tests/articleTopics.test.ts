import { describe, expect, it } from 'bun:test'
import articles from '../src/data/articles.json'
import topics from '../src/data/topics.json'

describe('article Hub topics', () => {
  it('gives each article at most one Hub topic, and only a known one', () => {
    const known = new Set(topics.map(t => t.slug))
    for (const a of articles as any[]) {
      expect((a.topics || []).length <= 1, a.slug).toBe(true)
      for (const t of a.topics || []) expect(known.has(t), `${a.slug}: ${t}`).toBe(true)
    }
  })
})
