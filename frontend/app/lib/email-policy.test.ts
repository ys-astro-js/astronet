import assert from "node:assert/strict"

import {
  isDevOtpSinkEnabled,
  isDevOtpSinkRequestAllowed,
} from "./email-otp-sink.server"
import { isAllowedSignupEmail, normalizeEmail } from "./email-policy"
import { assertTrustedJsonRequest } from "./login-approval-plugin.server"
import { getSafeRedirectPath } from "./safe-redirect"

assert.equal(normalizeEmail(" Astro.JS@Yonsei.Ac.Kr "), "astro.js@yonsei.ac.kr")
assert.equal(isAllowedSignupEmail("astro.js@yonsei.ac.kr"), true)
assert.equal(isAllowedSignupEmail("hello@akeboshi.cc"), false)
assert.equal(isAllowedSignupEmail("astro.js@dept.yonsei.ac.kr"), false)
assert.notEqual(process.env.AUTH_EMAIL_TRANSPORT ?? "sink", "smtp")

assert.equal(getSafeRedirectPath(null), "/")
assert.equal(getSafeRedirectPath("javascript:alert(1)"), "/")
assert.equal(getSafeRedirectPath("https://attacker.example"), "/")
assert.equal(getSafeRedirectPath("//attacker.example"), "/")
assert.equal(getSafeRedirectPath("/\\attacker.example"), "/")
assert.equal(
  getSafeRedirectPath("/settings/account?tab=security#passkeys"),
  "/settings/account?tab=security#passkeys"
)

const trustedOriginContext = {
  context: {
    isTrustedOrigin: (url: string) => url === "http://localhost:5173",
  },
}

assert.doesNotThrow(() =>
  assertTrustedJsonRequest({
    ...trustedOriginContext,
    request: new Request("http://localhost:5173/api/auth/login-approval/poll", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://localhost:5173",
      },
    }),
  })
)
assert.throws(() =>
  assertTrustedJsonRequest({
    ...trustedOriginContext,
    request: new Request("http://localhost:5173/api/auth/login-approval/poll", {
      method: "POST",
      headers: {
        "content-type": "text/plain",
        origin: "http://localhost:5173",
      },
    }),
  })
)
assert.throws(() =>
  assertTrustedJsonRequest({
    ...trustedOriginContext,
    request: new Request("http://localhost:5173/api/auth/login-approval/poll", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "http://attacker.example",
      },
    }),
  })
)

const originalEnv = {
  authEmailTransport: process.env.AUTH_EMAIL_TRANSPORT,
  authEnableDevOtpSink: process.env.AUTH_ENABLE_DEV_OTP_SINK,
  nodeEnv: process.env.NODE_ENV,
}

process.env.AUTH_EMAIL_TRANSPORT = "sink"
process.env.AUTH_ENABLE_DEV_OTP_SINK = "true"
process.env.NODE_ENV = "development"

assert.equal(isDevOtpSinkEnabled(), true)
assert.equal(
  isDevOtpSinkRequestAllowed(new Request("http://localhost:5173/dev/otp-sink")),
  true
)
assert.equal(
  isDevOtpSinkRequestAllowed(
    new Request("http://192.168.0.10:5173/dev/otp-sink")
  ),
  false
)

process.env.NODE_ENV = "production"
assert.equal(isDevOtpSinkEnabled(), false)

if (originalEnv.authEmailTransport === undefined) {
  delete process.env.AUTH_EMAIL_TRANSPORT
} else {
  process.env.AUTH_EMAIL_TRANSPORT = originalEnv.authEmailTransport
}

if (originalEnv.authEnableDevOtpSink === undefined) {
  delete process.env.AUTH_ENABLE_DEV_OTP_SINK
} else {
  process.env.AUTH_ENABLE_DEV_OTP_SINK = originalEnv.authEnableDevOtpSink
}

if (originalEnv.nodeEnv === undefined) {
  delete process.env.NODE_ENV
} else {
  process.env.NODE_ENV = originalEnv.nodeEnv
}
