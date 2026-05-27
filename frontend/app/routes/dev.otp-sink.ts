import {
  isDevOtpSinkRequestAllowed,
  listOtpSinkEntries,
} from "~/lib/email-otp-sink.server"

export function loader({ request }: { request: Request }) {
  if (!isDevOtpSinkRequestAllowed(request)) {
    throw new Response("Not found", { status: 404 })
  }

  return Response.json({
    transport: process.env.AUTH_EMAIL_TRANSPORT ?? "sink",
    entries: listOtpSinkEntries(),
  })
}
