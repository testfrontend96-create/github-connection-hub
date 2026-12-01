import { describe, expect, it } from 'bun:test'
import { selectHomePeople } from '../src/lib/homePeople'

const people = ['Andrew', 'Aubrey', 'Ben', 'Molly', 'Anna', 'Oleg'].map(name => ({ slug: name.toLowerCase(), name }))

describe('homepage biohackers', () => {
  it('shows four distinct profiles', () => {
    const selected = selectHomePeople([...people, people[0]], () => 0)
    expect(selected).toHaveLength(4)
    expect(new Set(selected.map(person => person.slug)).size).toBe(4)
  })
  it('excludes profiles whose first name is x regardless of case or title', () => {
    const excluded = ['x Placeholder', 'X Person', 'Dr. X Example'].map((name, i) => ({ slug: `excluded-${i}`, name }))
    expect(selectHomePeople([...excluded, ...people.slice(0, 4)], () => 0).map(person => person.name).sort())
      .toEqual(people.slice(0, 4).map(person => person.name).sort())
  })
  it('uses randomness rather than always choosing the first four', () => {
    expect(selectHomePeople(people, () => 0).map(person => person.slug))
      .not.toEqual(selectHomePeople(people, () => 0.999).map(person => person.slug))
  })
  it('chooses a different group from the previous load even if randomness repeats', () => {
    const previous = selectHomePeople(people, () => 0.999).map(person => person.slug)
    const next = selectHomePeople(people, () => 0.999, previous).map(person => person.slug)
    expect(next).toHaveLength(4)
    expect([...next].sort()).not.toEqual([...previous].sort())
  })
})