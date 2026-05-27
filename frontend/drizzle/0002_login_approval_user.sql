ALTER TABLE "login_approval" ALTER COLUMN "email" DROP NOT NULL;
--> statement-breakpoint
ALTER TABLE "login_approval" ADD COLUMN IF NOT EXISTS "user_id" text;
