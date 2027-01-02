// Current team member's permission level, set once after sign-in.
// Admin: edits, publishes and manages the team. Editor: edits and publishes only.
// Operator: everything an Editor does, plus view-only Analytics. Viewer: read-only panel.
// The database enforces each of these; this module only decides what the panel shows.
export type AdminRole = 'admin' | 'operator' | 'editor' | 'viewer' | 'none'
export const roleCanEdit = (r: AdminRole) => r === 'admin' || r === 'operator' || r === 'editor'
export const roleCanManageTeam = (r: AdminRole) => r === 'admin'
export const roleCanViewCounts = (r: AdminRole) => r === 'admin' || r === 'operator'
/** Tracking Scripts switches and IDs, and starting, stopping or deleting the Traffic Log. */
export const roleCanChangeTracking = (r: AdminRole) => r === 'admin'
let current: AdminRole = 'none'
export const setAdminRole = (r: AdminRole) => {
  current = r
  document.documentElement.classList.toggle('adm-viewer', r === 'viewer')
}
export const adminRole = () => current
export const canEdit = () => roleCanEdit(current)
export const canManageTeam = () => roleCanManageTeam(current)
export const canViewCounts = () => roleCanViewCounts(current)
export const canChangeTracking = () => roleCanChangeTracking(current)
