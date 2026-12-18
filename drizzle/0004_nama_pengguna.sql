ALTER TABLE "users" ADD COLUMN "username" text NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_role_known" CHECK ("users"."role" in ('admin', 'member'));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_lowercase" CHECK ("users"."username" = lower("users"."username"));