type Person = Record<string, any>

export function selectHomePeople<T extends Person>(people: T[], random = Math.random): T[] {
  const eligible = people.filter(person => {
    const firstName = String(person.name || '').trim().replace(/^(?:(?:dr|prof|mr|mrs|ms)\.?\s+)+/i, '').split(/\s+/)[0]
    return firstName?.toLowerCase() !== 'x'
  })
  const pool = [...new Map(eligible.map(person => [person.slug, person])).values()]
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  return pool.slice(0, 4)
}