CREATE TABLE "series_signups" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "series_signups_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"series_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "series_signups_series_user_unique" UNIQUE("series_id","user_id")
);
--> statement-breakpoint
ALTER TABLE "series_info" ADD COLUMN "venue_address" text;--> statement-breakpoint
ALTER TABLE "series_info" ADD COLUMN "venue_lat" double precision;--> statement-breakpoint
ALTER TABLE "series_info" ADD COLUMN "venue_lng" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "player_id" integer;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "home_lat" double precision;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "home_lng" double precision;--> statement-breakpoint
ALTER TABLE "series_signups" ADD CONSTRAINT "series_signups_series_id_series_info_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series_info"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "series_signups" ADD CONSTRAINT "series_signups_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_player_id_unique" UNIQUE("player_id");--> statement-breakpoint
ALTER TABLE "series_info" ADD CONSTRAINT "series_info_venue_point" CHECK (("series_info"."venue_lat" is null) = ("series_info"."venue_lng" is null)
        and coalesce("series_info"."venue_lat" between -90 and 90, true)
        and coalesce("series_info"."venue_lng" between -180 and 180, true));--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_home_point" CHECK (("users"."home_lat" is null) = ("users"."home_lng" is null)
        and coalesce("users"."home_lat" between -90 and 90, true)
        and coalesce("users"."home_lng" between -180 and 180, true));