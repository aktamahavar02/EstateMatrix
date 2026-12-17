/**
 * Rewrite tables compactly, giving back the space that dead rows and swollen indexes hold. Saves delete and
 * re-insert rows, so a bulk run leaves bloat behind. Autovacuum lets Postgres reuse it but never shrinks the files,
 * and Neon counts file size against the project's size limit (1024 MB on this project). Scripts only.
 *
 * Each bulk script compacts the tables it writes, once it is done. VACUUM FULL locks each table while it runs (a
 * few seconds each at the current sizes, so the site may stall briefly) and needs free space for a copy of the
 * table, so near the limit it can fail: that is reported, never fatal, since the data is already saved.
 */

/** The tables each bulk script writes. */
export const COMPACT_TABLES = {
  list: ["project"],
  images: ["project", "project_image"],
  inventory: ["inventory_snapshot", "inventory_block_snapshot"],
  // project_unit is left out: saves only touch it when units change, and it is the largest table to lock.
  detail: [
    "project_document", "project", "block_stage", "filing_certificate", "quarter_filing", "project_amenity",
    "progress_point", "annual_filing", "promoter_partner", "project_photo", "project_professional",
    "building_use_permission", "project_block", "previous_project", "promoter",
  ],
  track: ["promoter_track_link", "project_track", "promoter"],
  nearby: ["project_nearby"],
  places: ["place"],
} as const;

type Pool = {
  connect(): Promise<{ query(sql: string): Promise<{ rows: Record<string, unknown>[] }>; release(): void }>;
};

/** VACUUM FULL + ANALYZE each table in turn. Returns false when any table failed. */
export async function compactTables(pool: Pool, tables: readonly string[]): Promise<boolean> {
  const c = await pool.connect();
  const size = async () =>
    (await c.query("select round(pg_database_size(current_database()) / 1e6) as mb")).rows[0]!.mb as string;
  let ok = true;
  try {
    console.log(`compacting ${tables.length} tables, database ${await size()} MB`);
    for (const t of new Set(tables)) {
      const t0 = Date.now();
      try {
        await c.query(`vacuum (full, analyze) ${t}`);
        console.log(`  ${t}: ${Date.now() - t0} ms, database ${await size()} MB`);
      } catch (e) {
        ok = false;
        console.warn(`  ${t}: not compacted: ${(e as Error).message.split("\n")[0]}`);
      }
    }
  } finally {
    c.release();
  }
  return ok;
}
