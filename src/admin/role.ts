// Current team member's permission level, set once after sign-in.
// Admin: edits, publishes and manages the team. Editor: edits and publishes only.
// Viewer: read-only panel.
export type AdminRole = 'admin' | 'editor' | 'viewer' | 'none'
export const roleCanEdit = (r: AdminRole) => r === 'admin' || r === 'editor'
export const roleCanManageTeam = (r: AdminRole) => r === 'admin'
export const roleCanViewCounts = (r: AdminRole) => r === 'admin'
let current: AdminRole = 'none'
export const setAdminRole = (r: AdminRole) => {
  current = r
  document.documentElement.classList.toggle('adm-viewer', r === 'viewer')
}
export const adminRole = () => current
export const canEdit = () => roleCanEdit(current)
export const canManageTeam = () => roleCanManageTeam(current)
export const canViewCounts = () => roleCanViewCounts(current)
