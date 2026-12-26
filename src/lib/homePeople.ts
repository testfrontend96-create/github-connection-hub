type Person = Record<string, any>

export function selectHomePeople<T extends Person>(people: T[], random = Math.random, previousSlugs: string[] = []): T[] {
  const eligible = people.filter(person => {
    const firstName = String(person['name'] || '').trim().replace(/^(?:(?:dr|prof|mr|mrs|ms)\.?\s+)+/i, '').split(/\s+/)[0]
    return firstName?.toLowerCase() !== 'x'
  })
  const pool = [...new Map(eligible.map(person => [person['slug'], person])).values()]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const a = pool[i], b = pool[j]
    if (a !== undefined && b !== undefined) { pool[i] = b; pool[j] = a }
  }
  const selected = pool.slice(0, 4)
  if (pool.length > 4 && selected.every(person => previousSlugs.includes(person['slug']))) {
    const replacement = pool.slice(4).find(person => !previousSlugs.includes(person['slug']))
    if (replacement) selected[3] = replacement
  }
  return selected
}