type OtpType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email"

export type OtpSinkEntry = {
  email: string
  otp: string
  type: OtpType
  createdAt: string
}

const entries: OtpSinkEntry[] = []

export function isOtpSinkTransportEnabled() {
  return process.env.AUTH_EMAIL_TRANSPORT === "sink"
}

export function isDevOtpSinkEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.AUTH_ENABLE_DEV_OTP_SINK === "true" &&
    isOtpSinkTransportEnabled()
  )
}

export function isDevOtpSinkRequestAllowed(request: Request) {
  if (!isDevOtpSinkEnabled()) {
    return false
  }

  const hostname = new URL(request.url).hostname

  return (
    hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1"
  )
}

export function recordOtp(entry: Omit<OtpSinkEntry, "createdAt">) {
  const nextEntry = {
    ...entry,
    createdAt: new Date().toISOString(),
  }

  entries.unshift(nextEntry)
  entries.splice(25)

  console.info(
    `[auth:otp-sink] ${nextEntry.type} OTP for ${nextEntry.email}: ${nextEntry.otp}`
  )
}

export function listOtpSinkEntries() {
  return entries
}

export function clearOtpSinkEntries() {
  entries.splice(0)
}
