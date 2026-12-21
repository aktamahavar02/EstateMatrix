// Temporary rollout helper. Roll back by reverting the app and leaving the
// additive columns in place, preserving manual corrections and original data.
import { config } from "dotenv";
import { resolve } from "node:path";
import { classifyProjects, projectBatch } from "../packages/api/src/rera/classify-projects.ts";

config({ path: resolve(import.meta.dirname, "../apps/server/.env"), quiet: true });
const mode = process.argv[2];
if (!mode || !["--dry-run", "--apply", "--verify"].includes(mode)) {
  throw new Error("Use --dry-run, --apply or --verify");
}
const { db, closeDb } = await import("../packages/db/src/index.ts");
const apply = mode === "--apply";
try {
  const pool = db.$client;
  if (apply) {
    await pool.query(`alter table project
      add column if not exists property_types text[] not null default '{}',
      add column if not exists classification_source varchar,
      add column if not exists classification_confidence smallint`);
  }
  const migrated = (await pool.query(`select 1 from information_schema.columns
    where table_schema=current_schema() and table_name='project' and column_name='property_types'`)).rows.length > 0;
  if (!migrated && mode === "--verify") throw new Error("Run --apply first");
  let after = -1;
  const counts: Record<string, number> = {};
  const count = (key: string) => { counts[key] = (counts[key] ?? 0) + 1; };
  while (true) {
    const ids = await pool.query("select id from project where id>$1 order by id limit 500", [after]);
    const end = ids.rows.at(-1)?.id;
    if (end == null) break;
    const where = projectBatch(after, end);
    const rows = apply
      ? await db.transaction((tx) => classifyProjects(tx, where, true))
      : await classifyProjects(db, where, false, migrated);
    for (const r of rows) {
      count("projects");
      if (r.manual) { count("manual"); continue; }
      if (r.changed) count("changes");
      count(r.source ?? "unclassified");
      if (r.confidence) count("score " + r.confidence);
      for (const type of r.propertyTypes) count(type);
      if (/^(kalhaar bungalows|pratham villa)$/i.test(r.name)) console.log(r.id, r.name, r.propertyTypes);
    }
    after = end;
    if (apply) console.log("Committed through project", after);
  }
  console.log(mode, counts);
  if (apply) await pool.query("create index concurrently if not exists project_property_types_idx on project using gin(property_types)");
  if (mode === "--verify") {
    const index = await pool.query("select 1 from pg_index where indexrelid=to_regclass('project_property_types_idx') and indisvalid");
    if (counts.changes || !index.rowCount) throw new Error("Classification drift or missing index");
  }
} finally {
  await closeDb();
}
