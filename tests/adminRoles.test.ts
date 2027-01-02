import { expect, test } from 'bun:test'
import { roleCanChangeTracking, roleCanEdit, roleCanManageTeam, roleCanViewCounts } from '../src/admin/role'

test('Only Admins and Operators see Analytics and view counts', () => {
  expect(roleCanViewCounts('admin')).toBe(true)
  expect(roleCanViewCounts('operator')).toBe(true)
  for (const role of ['editor', 'viewer', 'none'] as const) {
    expect(roleCanViewCounts(role)).toBe(false)
  }
})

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

test('Operators edit like Editors and see Analytics, but cannot change tracking scripts or give access', () => {
  expect(roleCanEdit('operator')).toBe(true)
  expect(roleCanViewCounts('operator')).toBe(true)
  expect(roleCanChangeTracking('operator')).toBe(false)
  expect(roleCanManageTeam('operator')).toBe(false)
})

test('Only Admins change tracking scripts and give access', () => {
  expect(roleCanChangeTracking('admin')).toBe(true)
  expect(roleCanManageTeam('admin')).toBe(true)
  for (const role of ['operator', 'editor', 'viewer', 'none'] as const) {
    expect(roleCanChangeTracking(role)).toBe(false)
    expect(roleCanManageTeam(role)).toBe(false)
  }
})
