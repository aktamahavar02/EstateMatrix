CREATE TABLE "project_image" (
	"project_id" integer NOT NULL,
	"kind" varchar NOT NULL,
	"hash" varchar(16) NOT NULL,
	"sizes" text[] NOT NULL,
	"width" integer NOT NULL,
	"height" integer NOT NULL,
	"source" varchar NOT NULL,
	"source_uid" varchar,
	"source_page" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "project_image_pkey" PRIMARY KEY("project_id","kind","hash")
);
--> statement-breakpoint
ALTER TABLE "project_image" ADD CONSTRAINT "project_image_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE cascade ON UPDATE no action;