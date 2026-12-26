import { createFileRoute } from '@tanstack/react-router'
import { pageHead } from '../../lib/seoHead'
import KnowledgeBase from '../../pages/KnowledgeBase'

export const Route = createFileRoute('/_public/knowledge-base')({
  head: ({ match }) => pageHead(match),
  component: KnowledgeBase,
})
