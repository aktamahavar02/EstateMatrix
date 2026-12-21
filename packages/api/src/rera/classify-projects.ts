import type { db } from "@niveshghar/db";
import { sql, type SQL } from "drizzle-orm";
import { classifyProperty, type Signals } from "./property-types";

type Executor = Pick<typeof db, "execute">;

// Use the persisted blocks and units, including units retained during detail replay.
export async function classifyProjects(tx: Executor, where: SQL, write: boolean, migrated = true) {
  const result = await tx.execute(sql`
    select p.id, p.name, p.project_type as "projectType",
      ${migrated ? sql`p.property_types, p.classification_source, p.classification_confidence,` : sql``}
      array(select distinct usage from project_unit where project_id=p.id and usage is not null) usages,
      array(select name from project_block where project_id=p.id) blocks,
      exists(select 1 from project_block where project_id=p.id and floors>=5 and lifts>0) tall,
      -- Repeated unit positions on at least four floors. Exclude large runs
      -- of sequential house numbers where every suffix occurs.
      exists(select 1 from project_unit where project_id=p.id and usage='Residential'
        and flat ~ '^[A-Za-z -]*[1-9][0-9]?[0-9]{2}$'
        group by block having count(distinct right(flat,2)) between 2 and 40
        and count(distinct substring(flat from '([0-9]+)[0-9]{2}$')) >= 4
        and count(*) >= 3 * count(distinct right(flat,2))) numbered
    from project p where ${where} order by p.id ${write ? sql`for update` : sql``}`);
  const rows = (result.rows as (Signals & {
    id: number; property_types?: string[]; classification_source?: string | null;
    classification_confidence?: number | null;
  })[]).map((p) => {
    const c = classifyProperty(p);
    const manual = p.classification_source === "manual";
    const changed = !manual && (JSON.stringify(c.propertyTypes) !== JSON.stringify(p.property_types) ||
      c.source !== p.classification_source || c.confidence !== p.classification_confidence);
    return { id: p.id, name: p.name, ...c, manual, changed };
  });
  const changes = rows.filter((r) => r.changed);
  if (write && changes.length) {
    await tx.execute(sql`
      update project p set property_types=x.types, classification_source=x.source,
        classification_confidence=x.confidence
      from jsonb_to_recordset(${JSON.stringify(changes.map(({ id, propertyTypes, source, confidence }) =>
        ({ id, types: propertyTypes, source, confidence })))}::jsonb)
        as x(id int, types text[], source text, confidence smallint)
      where p.id=x.id and p.classification_source is distinct from 'manual'`);
  }
  return rows;
}

export const projectIdMatch = (id: number) => sql`p.id=${id}`;
export const projectBatch = (after: number, end: number) => sql`p.id>${after} and p.id<=${end}`;
