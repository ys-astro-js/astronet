import { createHash, randomBytes } from "node:crypto"

import { createAuthEndpoint, sessionMiddleware } from "better-auth/api"
import { APIError } from "better-auth"
import { setSessionCookie } from "better-auth/cookies"
import type { BetterAuthPlugin } from "better-auth"
import { z } from "zod"

const codeChars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

type LoginApprovalRecord = {
  id: string
  email?: string | null
  userId?: string | null
  pollTokenHash?: string | null
  code: string
  status: "pending" | "approved" | "denied" | "consumed"
  expiresAt: Date
  approvedBy?: string | null
}

type BrowserEndpointContext = {
  request?: Request
  context: {
    isTrustedOrigin: (
      url: string,
      settings?: { allowRelativePaths: boolean }
    ) => boolean
  }
}

function generateCode() {
  const bytes = randomBytes(8)

  return Array.from(bytes, (byte) => codeChars[byte % codeChars.length]).join(
    ""
  )
}

function generatePollToken() {
  return randomBytes(32).toString("base64url")
}

function hashPollToken(token: string) {
  return createHash("sha256").update(token).digest("base64url")
}

export function assertTrustedJsonRequest(ctx: BrowserEndpointContext) {
  const headers = ctx.request?.headers
  const contentType = headers?.get("content-type") ?? ""
  const origin = headers?.get("origin") ?? headers?.get("referer") ?? ""

  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw APIError.fromStatus("UNSUPPORTED_MEDIA_TYPE", {
      message: "Expected application/json.",
    })
  }

  if (
    !origin ||
    !ctx.context.isTrustedOrigin(origin, { allowRelativePaths: false })
  ) {
    throw APIError.fromStatus("FORBIDDEN", {
      message: "Invalid origin.",
    })
  }
}

export function loginApproval(): BetterAuthPlugin {
  return {
    id: "login-approval",
    schema: {
      loginApproval: {
        fields: {
          email: {
            type: "string",
            required: false,
          },
          userId: {
            type: "string",
            required: false,
          },
          pollTokenHash: {
            type: "string",
            required: true,
          },
          code: {
            type: "string",
            required: true,
            index: true,
          },
          status: {
            type: "string",
            required: true,
          },
          expiresAt: {
            type: "date",
            required: true,
          },
          approvedBy: {
            type: "string",
            required: false,
          },
          createdAt: {
            type: "date",
            required: false,
          },
          updatedAt: {
            type: "date",
            required: false,
          },
        },
      },
    },
    endpoints: {
      createLoginApprovalRequest: createAuthEndpoint(
        "/login-approval/request",
        {
          method: "POST",
        },
        async (ctx) => {
          const pollToken = generatePollToken()
          const request = (await ctx.context.adapter.create({
            model: "loginApproval",
            data: {
              code: generateCode(),
              pollTokenHash: hashPollToken(pollToken),
              status: "pending",
              expiresAt: new Date(Date.now() + 10 * 60 * 1000),
              createdAt: new Date(),
              updatedAt: new Date(),
            },
          })) as LoginApprovalRecord

          return ctx.json({
            requestId: request.id,
            pollToken,
            code: request.code,
            status: request.status,
            expiresAt: request.expiresAt,
            pollInterval: 3,
          })
        }
      ),
      getLoginApprovalStatus: createAuthEndpoint(
        "/login-approval/status",
        {
          method: "GET",
          query: z.object({
            code: z.string(),
          }),
        },
        async (ctx) => {
          const code = ctx.query.code.trim().replace(/-/g, "").toUpperCase()
          const request = (await ctx.context.adapter.findOne({
            model: "loginApproval",
            where: [{ field: "code", value: code }],
          })) as LoginApprovalRecord | null

          if (!request || request.expiresAt < new Date()) {
            return ctx.json({ code, status: "invalid" })
          }

          return ctx.json({
            code,
            status: request.status,
          })
        }
      ),
      approveLoginRequest: createAuthEndpoint(
        "/login-approval/approve",
        {
          method: "POST",
          body: z.object({
            code: z.string(),
          }),
          use: [sessionMiddleware],
        },
        async (ctx) => {
          const code = ctx.body.code.trim().replace(/-/g, "").toUpperCase()
          const request = (await ctx.context.adapter.findOne({
            model: "loginApproval",
            where: [{ field: "code", value: code }],
          })) as LoginApprovalRecord | null

          if (!request || request.expiresAt < new Date()) {
            throw APIError.fromStatus("BAD_REQUEST", {
              message: "Invalid or expired code.",
            })
          }

          if (request.status !== "pending") {
            throw APIError.fromStatus("BAD_REQUEST", {
              message: "Request already processed.",
            })
          }

          await ctx.context.adapter.update({
            model: "loginApproval",
            where: [{ field: "id", value: request.id }],
            update: {
              status: "approved",
              userId: ctx.context.session!.user.id,
              approvedBy: ctx.context.session!.user.id,
              updatedAt: new Date(),
            },
          })

          return ctx.json({ success: true })
        }
      ),
      denyLoginRequest: createAuthEndpoint(
        "/login-approval/deny",
        {
          method: "POST",
          body: z.object({
            code: z.string(),
          }),
          use: [sessionMiddleware],
        },
        async (ctx) => {
          const code = ctx.body.code.trim().replace(/-/g, "").toUpperCase()
          const request = (await ctx.context.adapter.findOne({
            model: "loginApproval",
            where: [{ field: "code", value: code }],
          })) as LoginApprovalRecord | null

          if (!request || request.expiresAt < new Date()) {
            throw APIError.fromStatus("BAD_REQUEST", {
              message: "Invalid or expired code.",
            })
          }

          await ctx.context.adapter.update({
            model: "loginApproval",
            where: [{ field: "id", value: request.id }],
            update: {
              status: "denied",
              approvedBy: ctx.context.session!.user.id,
              updatedAt: new Date(),
            },
          })

          return ctx.json({ success: true })
        }
      ),
      pollLoginApprovalRequest: createAuthEndpoint(
        "/login-approval/poll",
        {
          method: "POST",
          body: z.object({
            requestId: z.string(),
            pollToken: z.string(),
          }),
        },
        async (ctx) => {
          assertTrustedJsonRequest(ctx)

          const pollTokenHash = hashPollToken(ctx.body.pollToken)
          const request = (await ctx.context.adapter.findOne({
            model: "loginApproval",
            where: [
              { field: "id", value: ctx.body.requestId },
              { field: "pollTokenHash", value: pollTokenHash },
            ],
          })) as LoginApprovalRecord | null

          if (!request || request.expiresAt < new Date()) {
            return ctx.json({ status: "expired" })
          }

          if (request.status !== "approved") {
            return ctx.json({ status: request.status })
          }

          if (!request.userId) {
            return ctx.json({ status: "expired" })
          }

          const consumed = await ctx.context.adapter.updateMany({
            model: "loginApproval",
            where: [
              { field: "id", value: request.id },
              { field: "pollTokenHash", value: pollTokenHash },
              { field: "status", value: "approved" },
              { field: "expiresAt", value: new Date(), operator: "gt" },
            ],
            update: {
              status: "consumed",
              updatedAt: new Date(),
            },
          })

          if (consumed !== 1) {
            return ctx.json({ status: "expired" })
          }

          const user = await ctx.context.internalAdapter.findUserById(
            request.userId
          )

          if (!user) {
            throw APIError.fromStatus("BAD_REQUEST", {
              message: "User not found.",
            })
          }

          const session = await ctx.context.internalAdapter.createSession(
            user.id
          )
          await setSessionCookie(ctx, {
            session,
            user,
          })

          return ctx.json({ status: "approved" })
        }
      ),
    },
  }
}
