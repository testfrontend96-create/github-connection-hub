import { expect, test } from 'bun:test'
import { roleCanEdit, roleCanManageTeam, roleCanSeeStats } from '../src/admin/role'

test('Admins edit content and manage the team', () => {
  expect(roleCanEdit('admin')).toBe(true)
  expect(roleCanManageTeam('admin')).toBe(true)
})

test('Editors edit content but cannot reach Team and permissions', () => {
  expect(roleCanEdit('editor')).toBe(true)
  expect(roleCanManageTeam('editor')).toBe(false)
})

test('Viewers and signed-out visitors can do neither', () => {
  for (const r of ['viewer', 'none'] as const) {
    expect(roleCanEdit(r)).toBe(false)
    expect(roleCanManageTeam(r)).toBe(false)
  }
})

test('Only Admins can see Statistics', () => {
  expect(roleCanSeeStats('admin')).toBe(true)
  for (const r of ['editor', 'viewer', 'none'] as const) expect(roleCanSeeStats(r)).toBe(false)
})
