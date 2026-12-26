CREATE TABLE IF NOT EXISTS "project_inventory_type" (
  "project_id" integer NOT NULL REFERENCES "project"("id") ON DELETE CASCADE,
  "internal_dev_id" integer NOT NULL,
  "development_id" integer,
  "raw_type" text NOT NULL,
  "category" varchar,
  "total_units" integer,
  "booked_units" integer,
  "completed_units" integer,
  "carpet_area_m2" numeric(12,2),
  "exclusive_area_m2" numeric(12,2),
  "terrace_area_m2" numeric(12,2),
  "fetched_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "project_inventory_type_pkey" PRIMARY KEY ("project_id", "internal_dev_id")
);
CREATE INDEX IF NOT EXISTS "project_inventory_category_idx" ON "project_inventory_type" USING btree ("category", "project_id");
