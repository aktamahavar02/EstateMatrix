-- project_unit's natural key becomes its primary key, reusing the existing unique index, so no table rewrite. id
-- stays as a plain column for ordering, and its 60 MB primary-key index goes.
ALTER TABLE "project_unit" DROP CONSTRAINT "project_unit_pkey";--> statement-breakpoint
ALTER TABLE "project_unit" ADD CONSTRAINT "project_unit_pkey" PRIMARY KEY USING INDEX "project_unit_uq";--> statement-breakpoint
DROP INDEX "promoter_track_link_project_idx";
