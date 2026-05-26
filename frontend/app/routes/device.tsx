import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router"
import { Form, redirect, useLoaderData } from "react-router"
import { Check, X } from "lucide-react"

import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { requireUser } from "~/lib/auth-session.server"

export async function loader({ request }: LoaderFunctionArgs) {
  await requireUser(request)

  const url = new URL(request.url)
  const userCode = url.searchParams.get("user_code")?.trim() ?? ""

  if (!userCode) {
    return { userCode: "", status: "missing" }
  }

  const response = await fetch(
    new URL(`/api/auth/login-approval/status?code=${userCode}`, url),
    {
      headers: request.headers,
    }
  )

  if (!response.ok) {
    return { userCode, status: "invalid" }
  }

  const data = (await response.json()) as { status: string }
  return { userCode, status: data.status }
}

export async function action({ request }: ActionFunctionArgs) {
  await requireUser(request)

  const formData = await request.formData()
  const intent = String(formData.get("intent"))
  const userCode = String(formData.get("userCode")).trim()
  const url = new URL(request.url)
  const path =
    intent === "deny"
      ? "/api/auth/login-approval/deny"
      : "/api/auth/login-approval/approve"

  if (!userCode) {
    return redirect("/device")
  }

  const response = await fetch(new URL(path, url), {
    method: "POST",
    headers: {
      cookie: request.headers.get("cookie") ?? "",
      origin: request.headers.get("origin") ?? url.origin,
      "content-type": "application/json",
    },
    body: JSON.stringify({ code: userCode }),
  })

  if (!response.ok) {
    return redirect(`/device?user_code=${encodeURIComponent(userCode)}`)
  }

  return redirect("/settings/account")
}

export default function DeviceApproval() {
  const { userCode, status } = useLoaderData<typeof loader>()
  const canApprove = userCode && status === "pending"
  const needsCode = !userCode || status === "missing"

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Device approval</CardTitle>
          {!needsCode && (
            <CardDescription>
              Code {userCode} is currently {status}.
            </CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {needsCode && (
            <Form method="get">
              <FieldGroup>
                <Field>
                  <FieldLabel htmlFor="user_code">Approval code</FieldLabel>
                  <div className="flex gap-2">
                    <Input
                      id="user_code"
                      name="user_code"
                      placeholder="ABCD1234"
                      autoComplete="one-time-code"
                    />
                    <Button type="submit">Continue</Button>
                  </div>
                </Field>
              </FieldGroup>
            </Form>
          )}
        </CardContent>
        {!needsCode && (
          <CardFooter>
            <Form className="flex w-full gap-2" method="post">
              <input name="userCode" type="hidden" value={userCode} />
              <Button
                className="flex-1"
                disabled={!canApprove}
                name="intent"
                type="submit"
                value="approve"
              >
                <Check data-icon="inline-start" />
                Approve
              </Button>
              <Button
                className="flex-1"
                disabled={!canApprove}
                name="intent"
                type="submit"
                value="deny"
                variant="destructive"
              >
                <X data-icon="inline-start" />
                Deny
              </Button>
            </Form>
          </CardFooter>
        )}
      </Card>
    </main>
  )
}
