import { type RouteConfig, index, route } from "@react-router/dev/routes"

import { isDevOtpSinkEnabled } from "./lib/email-otp-sink.server"

const devOtpSinkRoutes = isDevOtpSinkEnabled()
  ? [route("dev/otp-sink", "routes/dev.otp-sink.ts")]
  : []

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("device", "routes/device.tsx"),
  route("settings/account", "routes/settings.account.tsx"),
  ...devOtpSinkRoutes,
  route("api/auth/*", "routes/api.auth.$.ts"),
] satisfies RouteConfig
