import { describe, expect, it } from 'bun:test'
import { prepareArticle, readArticlePreview } from '../src/lib/articlePreview'

describe('unpublished article previews', () => {
  const article = { title: 'Private draft', detail: { intro: 'Draft introduction', blocks: [{ t: 'note', label: 'My label', text: 'Unpublished quote' }] } }
  const now = Date.now()
  const storage = (value: unknown) => ({ getItem: (key: string) => key === 'hub-article-preview:token' ? JSON.stringify(value) : null })
  it('prepares the exact same article defaults for preview and applying edits without mutating the form', () => {
    expect(prepareArticle(article, 'private-draft')).toEqual({ ...article, slug: 'private-draft', sourceUrl: undefined, readTime: 1, categories: ['Health & Wellness'], excerpt: 'Draft introduction' })
    expect(article).not.toHaveProperty('slug')
  })
  it('reads unsaved article text and quote labels from this tab only', () => {
    const value = { slug: 'private-draft', article, createdAt: now }
    expect(readArticlePreview(storage(value), 'token', 'private-draft', now)?.article.detail.blocks[0]).toEqual({ t: 'note', label: 'My label', text: 'Unpublished quote' })
    expect(readArticlePreview({ getItem: () => null }, 'token', 'private-draft', now)).toBeNull()
  })
  it('does not resolve another article or an expired preview', () => {
    expect(readArticlePreview(storage({ slug: 'private-draft', article, createdAt: now }), 'token', 'other', now)).toBeNull()
    expect(readArticlePreview(storage({ slug: 'private-draft', article, createdAt: now - 86400001 }), 'token', 'private-draft', now)).toBeNull()
  })
})