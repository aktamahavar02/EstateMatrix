CREATE TABLE IF NOT EXISTS "project_inventory_type" (
	"project_id" integer NOT NULL REFERENCES "project"("id") ON DELETE cascade,
	"internal_dev_id" integer NOT NULL,
	"development_id" integer,
	"raw_type" text NOT NULL,
	"category" varchar,
	"total_units" integer,
	"booked_units" integer,
	"completed_units" integer,
	"carpet_area_m2" numeric(12, 2),
	"exclusive_area_m2" numeric(12, 2),
	"terrace_area_m2" numeric(12, 2),
	"fetched_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_inventory_type_pkey" PRIMARY KEY("project_id","internal_dev_id")
);
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "property_types" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "classification_source" varchar;--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "classification_confidence" smallint;--> statement-breakpoint
ALTER TABLE "user_projects" ADD COLUMN IF NOT EXISTS "note" text;--> statement-breakpoint
ALTER TABLE "user_projects" ADD COLUMN IF NOT EXISTS "visit_status" varchar;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_inventory_category_idx" ON "project_inventory_type" USING btree ("category","project_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "project_property_types_idx" ON "project" USING gin ("property_types");
