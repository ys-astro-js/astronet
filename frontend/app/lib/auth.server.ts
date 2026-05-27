import { betterAuth } from "better-auth"
import { drizzleAdapter } from "better-auth/adapters/drizzle"
import { APIError, createAuthMiddleware } from "better-auth/api"
import { admin } from "better-auth/plugins/admin"
import { emailOTP } from "better-auth/plugins/email-otp"
import { passkey } from "@better-auth/passkey"

import { db, schema } from "../../index"
import { isOtpSinkTransportEnabled, recordOtp } from "./email-otp-sink.server"
import { isAllowedSignupEmail, normalizeEmail } from "./email-policy"
import { loginApproval } from "./login-approval-plugin.server"

const passwordlessEmailPaths = new Set([
  "/email-otp/send-verification-otp",
  "/sign-in/email-otp",
  "/email-otp/check-verification-otp",
  "/email-otp/get-verification-otp",
  "/email-otp/verify-email",
  "/email-otp/request-password-reset",
  "/email-otp/reset-password",
  "/forget-password/email-otp",
  "/email-otp/request-email-change",
  "/email-otp/change-email",
])

function assertAllowedEmail(email: unknown) {
  if (typeof email !== "string" || !isAllowedSignupEmail(email)) {
    throw APIError.fromStatus("BAD_REQUEST", {
      message: "Only yonsei.ac.kr email addresses are allowed.",
    })
  }
}

function assertSinkEmailTransport() {
  if (!isOtpSinkTransportEnabled() || process.env.NODE_ENV === "production") {
    throw APIError.fromStatus("BAD_REQUEST", {
      message: "The OTP sink transport is only available in development.",
    })
  }
}

const trustedOrigins = (
  process.env.AUTH_TRUSTED_ORIGINS ??
  "http://localhost:5173,http://127.0.0.1:5173"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean)

export const auth = betterAuth({
  appName: "Astronet",
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  user: {
    deleteUser: {
      enabled: true,
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (!passwordlessEmailPaths.has(ctx.path)) {
        return
      }

      const email = ctx.body?.email ?? ctx.body?.newEmail ?? ctx.query?.email

      assertAllowedEmail(email)

      if (typeof ctx.body?.email === "string") {
        ctx.body.email = normalizeEmail(ctx.body.email)
      }

      if (typeof ctx.body?.newEmail === "string") {
        ctx.body.newEmail = normalizeEmail(ctx.body.newEmail)
      }

      if (typeof ctx.query?.email === "string") {
        ctx.query.email = normalizeEmail(ctx.query.email)
      }
    }),
  },
  plugins: [
    emailOTP({
      overrideDefaultEmailVerification: true,
      expiresIn: 5 * 60,
      allowedAttempts: 3,
      async sendVerificationOTP({ email, otp, type }) {
        assertSinkEmailTransport()
        assertAllowedEmail(email)
        recordOtp({ email: normalizeEmail(email), otp, type })
      },
    }),
    passkey({
      rpName: "Astronet",
    }),
    loginApproval(),
    admin(),
  ],
})
