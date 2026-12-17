CREATE TYPE "public"."bill_share_status" AS ENUM('unpaid', 'paid');--> statement-breakpoint
CREATE TYPE "public"."bill_split_method" AS ENUM('per_team', 'per_player');--> statement-breakpoint
CREATE TYPE "public"."bill_status" AS ENUM('open', 'closed', 'cancelled');--> statement-breakpoint
CREATE TABLE "bill_shares" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bill_shares_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"bill_id" integer NOT NULL,
	"team_id" integer,
	"player_id" integer,
	"amount" integer NOT NULL,
	"status" "bill_share_status" DEFAULT 'unpaid' NOT NULL,
	"paid_at" timestamp with time zone,
	"confirmed_by" text,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bill_shares_bill_team_unique" UNIQUE("bill_id","team_id"),
	CONSTRAINT "bill_shares_bill_player_unique" UNIQUE("bill_id","player_id"),
	CONSTRAINT "bill_shares_amount_positive" CHECK ("bill_shares"."amount" > 0),
	CONSTRAINT "bill_shares_one_participant" CHECK (num_nonnulls("bill_shares"."team_id", "bill_shares"."player_id") = 1),
	CONSTRAINT "bill_shares_paid_has_date" CHECK (("bill_shares"."status" = 'paid') = ("bill_shares"."paid_at" is not null))
);
--> statement-breakpoint
CREATE TABLE "bills" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bills_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer NOT NULL,
	"match_id" integer,
	"title" varchar(120) NOT NULL,
	"description" text,
	"total_amount" integer NOT NULL,
	"split_method" "bill_split_method" NOT NULL,
	"due_date" date,
	"status" "bill_status" DEFAULT 'open' NOT NULL,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bills_total_positive" CHECK ("bills"."total_amount" > 0)
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "players_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"team_id" integer NOT NULL,
	"name" varchar(80) NOT NULL,
	"position" varchar(40),
	"jersey_number" integer,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_bill_id_bills_id_fk" FOREIGN KEY ("bill_id") REFERENCES "public"."bills"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bill_shares" ADD CONSTRAINT "bill_shares_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bill_shares_team_idx" ON "bill_shares" USING btree ("team_id");--> statement-breakpoint
CREATE INDEX "bill_shares_player_idx" ON "bill_shares" USING btree ("player_id");--> statement-breakpoint
CREATE INDEX "bills_season_status_idx" ON "bills" USING btree ("season_id","status");--> statement-breakpoint
CREATE INDEX "bills_match_idx" ON "bills" USING btree ("match_id");--> statement-breakpoint
CREATE INDEX "players_team_idx" ON "players" USING btree ("team_id");