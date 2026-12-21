ALTER TABLE "bills" ADD COLUMN "series_id" integer;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_series_id_series_info_id_fk" FOREIGN KEY ("series_id") REFERENCES "public"."series_info"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bills" ADD CONSTRAINT "bills_series_id_unique" UNIQUE("series_id");