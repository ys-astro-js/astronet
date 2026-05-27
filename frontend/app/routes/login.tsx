import { useEffect, useMemo, useState } from "react"
import { KeyRound, Smartphone } from "lucide-react"
import { QRCodeSVG } from "qrcode.react"
import { useLoaderData, useSearchParams } from "react-router"

import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
} from "~/components/ui/field"
import { Input } from "~/components/ui/input"
import { authClient } from "~/lib/auth-client"
import { isAllowedSignupEmail, normalizeEmail } from "~/lib/email-policy"
import { getSafeRedirectPath } from "~/lib/safe-redirect"

type ApprovalLogin = {
  requestId: string
  pollToken: string
  code: string
  pollInterval: number
  approvalUrl: string
}

export function loader() {
  return {
    publicOrigin: process.env.AUTH_PUBLIC_ORIGIN || null,
  }
}

function getErrorMessage(error: unknown) {
  if (error && typeof error === "object" && "message" in error) {
    return String(error.message)
  }

  return "요청을 처리하지 못했습니다."
}

export default function Login() {
  const { publicOrigin } = useLoaderData<typeof loader>()
  const [searchParams] = useSearchParams()
  const redirectTo = getSafeRedirectPath(searchParams.get("redirectTo"))
  const [email, setEmail] = useState("")
  const [otp, setOtp] = useState("")
  const [status, setStatus] = useState("")
  const [approvalLogin, setApprovalLogin] = useState<ApprovalLogin | null>(null)
  const normalizedEmail = useMemo(() => normalizeEmail(email), [email])
  const emailAllowed = isAllowedSignupEmail(normalizedEmail)

  useEffect(() => {
    if (
      !window.PublicKeyCredential ||
      !PublicKeyCredential.isConditionalMediationAvailable
    ) {
      return
    }

    void PublicKeyCredential.isConditionalMediationAvailable().then(
      (available) => {
        if (available) {
          void authClient.signIn.passkey({ autoFill: true })
        }
      }
    )
  }, [])

  useEffect(() => {
    if (!approvalLogin) {
      return
    }

    const interval = window.setInterval(
      async () => {
        const response = await fetch("/api/auth/login-approval/poll", {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            requestId: approvalLogin.requestId,
            pollToken: approvalLogin.pollToken,
          }),
        })
        const data = (await response.json()) as { status: string }

        if (response.ok && data.status === "approved") {
          window.clearInterval(interval)
          window.location.assign(redirectTo)
        }

        if (data.status === "denied" || data.status === "expired") {
          window.clearInterval(interval)
          setStatus(`Login request ${data.status}.`)
        }
      },
      Math.max(approvalLogin.pollInterval, 3) * 1000
    )

    return () => window.clearInterval(interval)
  }, [approvalLogin, redirectTo])

  async function signInWithPasskey() {
    setStatus("")
    const result = await authClient.signIn.passkey()

    if (result.error) {
      setStatus(getErrorMessage(result.error))
      return
    }

    window.location.assign(redirectTo)
  }

  async function sendOtp() {
    setStatus("")

    if (!emailAllowed) {
      setStatus("yonsei.ac.kr 이메일만 사용할 수 있습니다.")
      return
    }

    const result = await authClient.emailOtp.sendVerificationOtp({
      email: normalizedEmail,
      type: "sign-in",
    })

    setStatus(
      result.error
        ? getErrorMessage(result.error)
        : "OTP가 dev sink에 기록되었습니다."
    )
  }

  async function verifyOtp() {
    setStatus("")
    const result = await authClient.signIn.emailOtp({
      email: normalizedEmail,
      otp,
      name: normalizedEmail.split("@")[0],
    })

    if (result.error) {
      setStatus(getErrorMessage(result.error))
      return
    }

    window.location.assign(redirectTo)
  }

  async function startApprovalLogin() {
    setStatus("")

    const response = await fetch("/api/auth/login-approval/request", {
      method: "POST",
      credentials: "include",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({}),
    })
    const data = await response.json()

    if (!response.ok) {
      setStatus(getErrorMessage(data))
      return
    }

    const result = data as Omit<ApprovalLogin, "approvalUrl">
    setApprovalLogin({
      ...result,
      approvalUrl: `${
        publicOrigin || window.location.origin
      }/device?user_code=${result.code}`,
    })
  }

  return (
    <main className="flex min-h-svh items-center justify-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign in</CardTitle>
        </CardHeader>
        <CardContent>
          <FieldGroup>
            <FieldGroup>
              <Field>
                <Button
                  className="w-full"
                  size="lg"
                  onClick={signInWithPasskey}
                >
                  <KeyRound data-icon="inline-start" />
                  Sign in with passkey
                </Button>
              </Field>
              <Field>
                <Button
                  className="w-full"
                  size="lg"
                  variant="outline"
                  onClick={startApprovalLogin}
                >
                  <Smartphone data-icon="inline-start" />
                  Approve from another device
                </Button>
              </Field>
            </FieldGroup>

            {approvalLogin && (
              <FieldGroup>
                <Field>
                  <QRCodeSVG value={approvalLogin.approvalUrl} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="approval-code">Approval code</FieldLabel>
                  <Input
                    id="approval-code"
                    readOnly
                    value={approvalLogin.code}
                  />
                  <FieldDescription>
                    {approvalLogin.approvalUrl}
                  </FieldDescription>
                </Field>
              </FieldGroup>
            )}

            <FieldSeparator />

            <FieldGroup>
              <Field data-invalid={Boolean(email) && !emailAllowed}>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input
                  id="email"
                  value={email}
                  autoComplete="username webauthn"
                  aria-invalid={Boolean(email) && !emailAllowed}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {Boolean(email) && !emailAllowed && (
                  <FieldDescription>
                    yonsei.ac.kr 이메일만 사용할 수 있습니다.
                  </FieldDescription>
                )}
              </Field>
              <Field>
                <FieldLabel htmlFor="otp">OTP</FieldLabel>
                <div className="flex gap-2">
                  <Input
                    id="otp"
                    value={otp}
                    inputMode="numeric"
                    placeholder="000000"
                    onChange={(event) => setOtp(event.target.value)}
                  />
                  <Button variant="secondary" onClick={sendOtp}>
                    Send
                  </Button>
                  <Button onClick={verifyOtp}>Verify</Button>
                </div>
              </Field>
            </FieldGroup>
          </FieldGroup>
        </CardContent>
        {status && (
          <CardFooter>
            <CardDescription>{status}</CardDescription>
          </CardFooter>
        )}
      </Card>
    </main>
  )
}
