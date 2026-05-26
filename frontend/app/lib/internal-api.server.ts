import { requireUser } from "./auth-session.server"

const backendUrl = process.env.BACKEND_URL ?? "http://127.0.0.1:8000"

export async function callInternalApi(
  request: Request,
  path: string,
  init: RequestInit = {}
) {
  const user = await requireUser(request)
  const headers = new Headers(init.headers)

  headers.set("x-astronet-user-id", user.id)
  headers.set("x-astronet-user-email", user.email)
  headers.set("x-astronet-user-role", user.role ?? "user")

  return fetch(new URL(path, backendUrl), {
    ...init,
    headers,
  })
}
