/** Name of the hidden trap field on the Subscribe forms; real visitors never see or fill it. */
export const SIGNUP_TRAP_FIELD = 'hub_confirm'

// Placeholder domains reserved for documentation and testing; nobody receives mail there.
// The same rule is enforced by the Inbox's insert policy, so a direct request cannot skip it.
const TEST_DOMAIN = /(^|\.)(example\.(com|org|net)|example|test|invalid|localhost)$/
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

export type SignupSpamReason = 'trap' | 'invalid' | 'test-address'

/** Why a newsletter sign-up should not be saved, or null when it looks genuine. */
export function signupSpamReason(email: string, trap = ''): SignupSpamReason | null {
  if (trap.trim()) return 'trap'
  const value = email.trim()
  if (value.length > 255 || !EMAIL.test(value)) return 'invalid'
  const domain = value.slice(value.lastIndexOf('@') + 1).toLowerCase()
  return TEST_DOMAIN.test(domain) ? 'test-address' : null
}
