import { db } from "@niveshghar/db";
import * as t from "@niveshghar/db/schema/rera";
import { desc, eq, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { resolveScope } from "../rera/store";
import { caseFlags, clean } from "./track-risk";
import type { ComplaintKind, ComplaintListPage } from "./types";

/**
 * The RERA complaints list: projects whose saved track record (`project_track`, filled by
 * `pnpm fetch:gujrera:track`) lists an open complaint, an open authority action or a penalty notice.
 */

const PAGE_SIZE = 50;

// Named `p` because `resolveScope` writes its conditions for that alias.
const p = alias(t.project, "p");
const track = t.projectTrack;

const openCases = sql`(coalesce(${track.openComplaints}, 0) + coalesce(${track.openAuthorityActions}, 0))`;

/** What puts a project on the list, and what "most first" counts. Must agree with when `caseFlags` flags them. */
const COUNT: Record<ComplaintKind, SQL> = {
  all: sql`(${openCases} + coalesce(${track.penaltyNotices}, 0))`,
  complaints: sql`coalesce(${track.openComplaints}, 0)`,
  actions: sql`coalesce(${track.openAuthorityActions}, 0)`,
  penalties: sql`coalesce(${track.penaltyNotices}, 0)`,
};

/** One page of projects of one kind, matching the search the same way as the project search. */
export async function readComplaints(input: {
  query?: string;
  kind: ComplaintKind;
  offset: number;
}): Promise<ComplaintListPage> {
  const scope = await resolveScope({ query: input.query });
  const [rows, [coverage]] = await Promise.all([
    db
      .select({
        id: p.id,
        name: p.name,
        regNo: p.regNo,
        promoterName: p.promoterName,
        address: p.address,
        district: p.district,
        track,
        total: sql<number>`count(*) over ()::int`,
      })
      .from(track)
      .innerJoin(p, eq(p.id, track.projectId))
      .where(sql`${COUNT[input.kind]} > 0 and ${scope.where}`)
      // Projects with open cases come before those with penalty notices only. The id makes the order total, so
      // paging never repeats or skips a row.
      .orderBy(
        ...(input.kind === "all" ? [] : [desc(COUNT[input.kind])]),
        desc(openCases),
        desc(COUNT.penalties),
        p.id,
      )
      .limit(PAGE_SIZE + 1)
      .offset(input.offset),
    db
      .select({ saved: sql<number>`count(${track.projectId})::int`, projects: sql<number>`count(*)::int` })
      .from(p)
      .leftJoin(track, eq(track.projectId, p.id)),
  ]);
  return {
    items: rows.slice(0, PAGE_SIZE).map((r) => ({
      id: r.id,
      name: clean(r.name),
      regNo: r.regNo,
      promoterName: r.promoterName ? clean(r.promoterName) : null,
      address: r.address ? clean(r.address) : null,
      district: r.district,
      flags: caseFlags(r.track),
      fetchedAt: r.track.fetchedAt.toISOString(),
    })),
    total: rows[0]?.total ?? 0,
    nextOffset: rows.length > PAGE_SIZE ? input.offset + PAGE_SIZE : null,
    closeMatch: scope.closeMatch,
    coverage: coverage!,
  };
}
