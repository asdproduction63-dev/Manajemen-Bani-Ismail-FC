CREATE TABLE "player_transfers" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "player_transfers_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"player_id" integer NOT NULL,
	"from_team_id" integer NOT NULL,
	"to_team_id" integer NOT NULL,
	"season_id" integer,
	"transferred_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" text,
	CONSTRAINT "player_transfers_distinct_teams" CHECK ("player_transfers"."from_team_id" <> "player_transfers"."to_team_id")
);
--> statement-breakpoint
ALTER TABLE "seasons" ADD COLUMN "squad_limit" integer;--> statement-breakpoint
ALTER TABLE "player_transfers" ADD CONSTRAINT "player_transfers_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_transfers" ADD CONSTRAINT "player_transfers_from_team_id_teams_id_fk" FOREIGN KEY ("from_team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_transfers" ADD CONSTRAINT "player_transfers_to_team_id_teams_id_fk" FOREIGN KEY ("to_team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_transfers" ADD CONSTRAINT "player_transfers_season_id_seasons_id_fk" FOREIGN KEY ("season_id") REFERENCES "public"."seasons"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "player_transfers" ADD CONSTRAINT "player_transfers_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "player_transfers_player_idx" ON "player_transfers" USING btree ("player_id","transferred_at");--> statement-breakpoint
CREATE INDEX "player_transfers_season_idx" ON "player_transfers" USING btree ("season_id");--> statement-breakpoint
ALTER TABLE "seasons" ADD CONSTRAINT "seasons_squad_limit_positive" CHECK ("seasons"."squad_limit" is null or "seasons"."squad_limit" > 0);