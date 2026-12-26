export function embeddedNewsletterLocation(blocks: any[], index: number): string {
  const section = blocks.slice(0, index).reverse().find(b => ['h2', 'h3', 'h4'].includes(b.t))?.text
  const number = blocks.slice(0, index + 1).filter(b => b.t === 'newsletter').length
  return `In article${section ? ` — ${section}` : ''} (form ${number})`
}

export function newsletterEntry(fields: Record<string, string>, source: string, formLocation: string) {
  return { ...fields, source, formLocation }
}