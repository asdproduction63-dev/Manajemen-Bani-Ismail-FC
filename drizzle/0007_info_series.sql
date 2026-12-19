CREATE TYPE "public"."lineup_role" AS ENUM('player', 'captain', 'acting_captain');--> statement-breakpoint
CREATE TABLE "series_info" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "series_info_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"season_id" integer,
	"play_date" date NOT NULL,
	"title" varchar(60) NOT NULL,
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone,
	"venue" varchar(120),
	"maps_url" text,
	"fee_player" integer,
	"fee_keeper" integer,
	"contact_name" varchar(80),
	"contact_whatsapp" varchar(20),
	"payment_info" text,
	"notes" text,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "series_info_play_date_unique" UNIQUE("play_date"),
	CONSTRAINT "series_info_end_after_start" CHECK ("series_info"."end_at" is null or "series_info"."end_at" > "series_info"."start_at"),
	CONSTRAINT "series_info_fees_not_negative" CHECK (coalesce("series_info"."fee_player", 0) >= 0 and coalesce("series_info"."fee_keeper", 0) >= 0)
);
--> statement-breakpoint
CREATE TABLE "series_lineup" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "series_lineup_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"series_id" integer NOT NULL,
	"team_id" integer,
	"player_id" integer,
	"guest_name" varchar(80),
	"role" "lineup_role" DEFAULT 'player' NOT NULL,
	"is_keeper" boolean DEFAULT false NOT NULL,
	CONSTRAINT "series_lineup_series_player_unique" UNIQUE("series_id","player_id"),
	CONSTRAINT "series_lineup_one_person" CHECK (num_nonnulls("series_lineup"."player_id", "series_lineup"."guest_name") = 1)
);
--> statement-breakpoint
ALTER TABLE "series_info" ADD CONSTRAINT "series_info_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_info" ADD CONSTRAINT "series_info_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_lineup" ADD CONSTRAINT "series_lineup_series_id_series_info_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series_info"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_lineup" ADD CONSTRAINT "series_lineup_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_lineup" ADD CONSTRAINT "series_lineup_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "series_lineup_series_idx" ON "series_lineup" USING btree ("series_id");