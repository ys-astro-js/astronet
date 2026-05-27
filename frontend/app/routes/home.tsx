import type { LoaderFunctionArgs } from "react-router"
import { Link, useLoaderData } from "react-router"

import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { requireUser } from "~/lib/auth-session.server"

export async function loader({ request }: LoaderFunctionArgs) {
  const user = await requireUser(request)

  return { user }
}

export default function Home() {
  const { user } = useLoaderData<typeof loader>()

  return (
    <main className="flex min-h-svh items-center p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Welcome, {user.name || user.email}</CardTitle>
        </CardHeader>
        <CardContent>
          <Button render={<Link to="/settings/account" />}>
            Account settings
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}
