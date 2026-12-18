CREATE TABLE "match_goals" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "match_goals_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"match_id" integer NOT NULL,
	"team_id" integer NOT NULL,
	"scorer_id" integer NOT NULL,
	"assist_id" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "match_goals_assist_not_scorer" CHECK ("match_goals"."assist_id" is null or "match_goals"."assist_id" <> "match_goals"."scorer_id")
);
--> statement-breakpoint
ALTER TABLE "match_goals" ADD CONSTRAINT "match_goals_match_id_matches_id_fk" FOREIGN KEY ("match_id") REFERENCES "public"."matches"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_goals" ADD CONSTRAINT "match_goals_team_id_teams_id_fk" FOREIGN KEY ("team_id") REFERENCES "public"."teams"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_goals" ADD CONSTRAINT "match_goals_scorer_id_players_id_fk" FOREIGN KEY ("scorer_id") REFERENCES "public"."players"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "match_goals" ADD CONSTRAINT "match_goals_assist_id_players_id_fk" FOREIGN KEY ("assist_id") REFERENCES "public"."players"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "match_goals_match_idx" ON "match_goals" USING btree ("match_id");--> statement-breakpoint
CREATE INDEX "match_goals_scorer_idx" ON "match_goals" USING btree ("scorer_id");--> statement-breakpoint
CREATE INDEX "match_goals_assist_idx" ON "match_goals" USING btree ("assist_id");