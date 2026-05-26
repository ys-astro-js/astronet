CREATE TABLE IF NOT EXISTS "login_approval" (
  "id" text PRIMARY KEY NOT NULL,
  "email" text,
  "user_id" text,
  "code" text NOT NULL,
  "status" text NOT NULL,
  "expires_at" timestamp NOT NULL,
  "approved_by" text,
  "created_at" timestamp DEFAULT now(),
  "updated_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "loginApproval_code_idx" ON "login_approval" ("code");
