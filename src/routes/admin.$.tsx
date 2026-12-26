import { createFileRoute } from '@tanstack/react-router'

// Addresses below /admin are drawn by the editor mounted in admin.tsx.
export const Route = createFileRoute('/admin/$')({
  ssr: false,
  component: () => null,
})
