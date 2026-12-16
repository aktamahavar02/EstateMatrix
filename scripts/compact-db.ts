/**
 * Compact every table the bulk scripts write (see ./db-compact.ts). Each bulk script already compacts its own
 * tables when it finishes; run this by hand after an interrupted run, or to check the database size.
 *
 *   pnpm db:compact
 *
 * Needs DATABASE_URL (read from apps/server/.env).
 */
import { config } from "dotenv";
import { resolve } from "node:path";
import { COMPACT_TABLES, compactTables } from "./db-compact.ts";

config({ path: resolve(import.meta.dirname, "../apps/server/.env"), quiet: true });

async function main() {
  const { closeDb, db } = await import("../packages/db/src/index.ts");
  try {
    if (!(await compactTables(db.$client, Object.values(COMPACT_TABLES).flat()))) process.exitCode = 1;
  } finally {
    await closeDb();
  }
}

await main();
