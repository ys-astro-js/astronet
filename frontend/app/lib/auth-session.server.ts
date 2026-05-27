import { redirect } from "react-router"

import { auth } from "./auth.server"

export type AuthUser = NonNullable<
  Awaited<ReturnType<typeof getSession>>
>["user"] & {
  role?: "user" | "admin" | string | null
}

export async function getSession(request: Request) {
  return auth.api.getSession({
    headers: request.headers,
  })
}

export async function requireUser(request: Request) {
  const session = await getSession(request)

  if (!session) {
    const url = new URL(request.url)
    throw redirect(`/login?redirectTo=${encodeURIComponent(url.pathname)}`)
  }

  return session.user as AuthUser
}

export async function requireAdmin(request: Request) {
  const user = await requireUser(request)

  if (user.role !== "admin") {
    throw new Response("Forbidden", { status: 403 })
  }

  return user
}
