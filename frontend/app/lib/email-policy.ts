export const ALLOWED_EMAIL_DOMAIN = "yonsei.ac.kr"
export const ALLOWED_EMAIL_SUFFIX = `@${ALLOWED_EMAIL_DOMAIN}`

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function isAllowedSignupEmail(email: string) {
  return normalizeEmail(email).endsWith(ALLOWED_EMAIL_SUFFIX)
}
