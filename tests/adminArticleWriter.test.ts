import { expect, it } from 'bun:test'
import { mergeArticleDetail } from '../src/lib/articleDetailMerge'
import { KIND_DEFS } from '../src/admin/schemas'
import hairArticle from '../src/data/article-details/top-peptides-for-hair-growth.json'

const article = KIND_DEFS.find(def => def.kind === 'article')!
const writer = (base: any, edit?: any) => article.author!({ detail: mergeArticleDetail(base, edit) })

it('Admin lists the writer present in the built-in individual article', () => {
  expect(writer(hairArticle)?.name).toBe('Gary Herman')
  expect(writer(hairArticle)?.image).toBe(hairArticle.author.image)
})

it('an article edit without writer changes retains the original writer', () => {
  expect(writer(hairArticle, { intro: 'Updated opening' })?.name).toBe('Gary Herman')
})

it('saved or staged writer edits override the built-in writer just as on the article page', () => {
  const edited = { name: 'Updated writer', role: 'Editor', email: 'writer@example.com' }
  expect(writer(hairArticle, { author: edited })).toEqual(edited)
})

it('new articles show their own writer and missing or removed writers are not invented', () => {
  expect(writer(undefined, { author: { name: 'New writer' } })?.name).toBe('New writer')
  expect(writer(undefined)).toBeNull()
  expect(writer(hairArticle, { author: null })).toBeNull()
})