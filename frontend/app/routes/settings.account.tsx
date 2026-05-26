import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router"
import { Form, redirect, useLoaderData, useNavigation } from "react-router"
import { and, desc, eq } from "drizzle-orm"
import { KeyRound, Plus, Trash2 } from "lucide-react"

import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "~/components/ui/empty"
import { Separator } from "~/components/ui/separator"
import { passkey, session } from "~/db/auth-schema"
import { db } from "../../index"
import { auth } from "~/lib/auth.server"
import { authClient } from "~/lib/auth-client"
import { requireUser } from "~/lib/auth-session.server"

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request)
  const [passkeys, sessions] = await Promise.all([
    db
      .select({
        id: passkey.id,
        name: passkey.name,
        createdAt: passkey.createdAt,
        deviceType: passkey.deviceType,
        backedUp: passkey.backedUp,
      })
      .from(passkey)
      .where(eq(passkey.userId, user.id))
      .orderBy(desc(passkey.createdAt)),
    db
      .select({
        id: session.id,
        createdAt: session.createdAt,
        expiresAt: session.expiresAt,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
      })
      .from(session)
      .where(eq(session.userId, user.id))
      .orderBy(desc(session.createdAt)),
  ])

  return { user, passkeys, sessions }
}

export async function action({ request }: ActionFunctionArgs) {
  const user = await requireUser(request)
  const formData = await request.formData()
  const intent = String(formData.get("intent"))

  if (intent === "delete-passkey") {
    const passkeyId = String(formData.get("passkeyId"))
    await db
      .delete(passkey)
      .where(and(eq(passkey.id, passkeyId), eq(passkey.userId, user.id)))
    return redirect("/settings/account")
  }

  if (intent === "delete-account") {
    await auth.api.deleteUser({
      body: {},
      headers: request.headers,
    })
    return redirect("/login")
  }

  return redirect("/settings/account")
}

export default function AccountSettings() {
  const { user, passkeys, sessions } = useLoaderData<typeof loader>()
  const navigation = useNavigation()
  const busy = navigation.state !== "idle"

  async function addPasskey() {
    const result = await authClient.passkey.addPasskey({
      name: navigator.userAgent.slice(0, 80),
    })

    if (!result.error) {
      window.location.reload()
    }
  }

  return (
    <main className="min-h-svh p-6">
      <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-[280px_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{user.name || user.email}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="break-all">{user.email}</p>
            <Badge variant="secondary">{user.role ?? "user"}</Badge>
          </CardContent>
        </Card>

        <section className="flex flex-col gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Passkeys</CardTitle>
              <CardAction>
                <Button onClick={addPasskey} type="button">
                  <Plus data-icon="inline-start" />
                  Add passkey
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {passkeys.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyTitle>No passkeys</EmptyTitle>
                    <EmptyDescription>No passkeys registered.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              ) : (
                <div className="flex flex-col gap-4">
                  {passkeys.map((item, index) => (
                    <div className="flex flex-col gap-4" key={item.id}>
                      {index > 0 && <Separator />}
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <p>{item.name || "Unnamed passkey"}</p>
                          <p>
                            {item.deviceType} ·{" "}
                            {item.backedUp ? "synced" : "single device"}
                          </p>
                        </div>
                        <Form method="post">
                          <input
                            name="intent"
                            type="hidden"
                            value="delete-passkey"
                          />
                          <input
                            name="passkeyId"
                            type="hidden"
                            value={item.id}
                          />
                          <Button
                            aria-label="Delete passkey"
                            disabled={busy}
                            size="icon"
                            type="submit"
                            variant="ghost"
                          >
                            <Trash2 data-icon="inline-start" />
                          </Button>
                        </Form>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sessions</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {sessions.map((item, index) => (
                <div className="flex flex-col gap-4" key={item.id}>
                  {index > 0 && <Separator />}
                  <div className="flex items-start gap-3">
                    <KeyRound data-icon="inline-start" />
                    <div className="min-w-0">
                      <p>{item.userAgent || "Unknown device"}</p>
                      <p>Expires {new Date(item.expiresAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Account deletion</CardTitle>
            </CardHeader>
            <CardFooter>
              <Form method="post">
                <input name="intent" type="hidden" value="delete-account" />
                <Button disabled={busy} type="submit" variant="destructive">
                  <Trash2 data-icon="inline-start" />
                  Delete account
                </Button>
              </Form>
            </CardFooter>
          </Card>
        </section>
      </div>
    </main>
  )
}
