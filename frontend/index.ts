import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres"
import * as authSchema from "./app/db/auth-schema"

export const schema = {
  ...authSchema,
}

export const db = drizzle(process.env.DATABASE_URL!, {
  schema,
})
