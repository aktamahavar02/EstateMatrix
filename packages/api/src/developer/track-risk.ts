import type * as t from "@niveshghar/db/schema/rera";

import { END_REPORT_STATUSES } from "../rera/track-fetch";
import type { TrackFlag, TrackProject, TrackRisk } from "./types";

/**
 * The Track Records risk rule, in one place for every client. No database access, so the fetch script can
 * preview verdicts in a dry run.
 */

/** "End report due" (watch) when the end date is within this many calendar months and no end report is filed. */
export const WATCH_MONTHS = 6;

export const RISK_ORDER: Record<TrackRisk, number> = { problem: 0, watch: 1, unknown: 2, ok: 3 };

export const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const laterDate = (a: string | null, b: string | null) => (a && b ? (a > b ? a : b) : (a ?? b));
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** The project_track columns the risk rule reads; any saved row or parsed response fits. */
type Track = Pick<
  typeof t.projectTrack.$inferSelect,
  | "startDate"
  | "endDate"
  | "qprTotal"
  | "qprByStatus"
  | "qprSummary"
  | "endReportStatus"
  | "endReportOn"
  | "complaints"
  | "gujreraComplaintCount"
  | "openComplaints"
  | "authorityActions"
  | "openAuthorityActions"
  | "penaltyNotices"
  | "penaltyAmount"
>;
/** The columns about complaints, authority actions and penalty notices. */
type CaseColumns = Pick<
  Track,
  | "complaints"
  | "gujreraComplaintCount"
  | "openComplaints"
  | "authorityActions"
  | "openAuthorityActions"
  | "penaltyNotices"
  | "penaltyAmount"
>;
export type Ours = { extendedEnd: string | null; hasDetail: boolean; overdue: number };

/**
 * GujRERA counts more cases than it lists: the unlisted ones may be open, so the listed open counts are only a
 * lower bound. A listed open case is still a problem ("at least").
 */
function listing(track: CaseColumns) {
  const { complaints, authorityActions, gujreraComplaintCount: counted } = track;
  const listed = (complaints ?? 0) + (authorityActions ?? 0);
  const short = counted != null && complaints != null && authorityActions != null && counted > listed;
  return { listed, counted, short };
}

/**
 * What a saved record says about complaints, authority actions and penalty notices, worst tone first. The one
 * wording for these, on the track record and on the RERA complaints list.
 */
export function caseFlags(track: CaseColumns): TrackFlag[] {
  const { complaints, openComplaints, authorityActions, openAuthorityActions, penaltyNotices, penaltyAmount } = track;
  const { listed, counted, short } = listing(track);
  const of = (n: number | null) => (short ? `${n} listed; GujRERA counts ${counted} cases, lists ${listed}` : `${n} in all`);

  const flags: TrackFlag[] = [];
  const add = (tone: TrackFlag["tone"], text: string) => flags.push({ tone, text });
  if (openComplaints) add("problem", `${short ? "At least " : ""}${plural(openComplaints, "open complaint")} (${of(complaints)})`);
  if (openAuthorityActions)
    add("problem", `${short ? "At least " : ""}${plural(openAuthorityActions, "open authority action")} (${of(authorityActions)})`);
  if (penaltyNotices) {
    const amount =
      penaltyAmount == null ? " (amount not known)" : penaltyAmount > 0 ? ` (₹${penaltyAmount.toLocaleString("en-IN")})` : "";
    add("watch", `${plural(penaltyNotices, "penalty notice")}${amount}`);
  }
  if (complaints == null) add("unknown", "Complaints not known");
  if (authorityActions == null) add("unknown", "Authority actions not known");
  if (short && !openComplaints && !openAuthorityActions)
    add("unknown", `Open complaints not known (GujRERA counts ${counted} cases, lists ${listed})`);
  return flags;
}

/**
 * One project with GujRERA's summary, our own overdue count, and its risk. Exported so the fetch script can show
 * the verdicts of a dry run; `today` and `watchUntil` are YYYY-MM-DD.
 */
export function trackProject(
  link: { projectId: number; projectName: string; regNo: string | null; projectPromoterId: number | null; projectPromoterName: string | null },
  track: Track | undefined,
  ours: Ours | undefined,
  today: string,
  watchUntil: string,
): TrackProject {
  // GujRERA's pdate may predate an extension we know of; never call a project late that was extended.
  const endDate = laterDate(track?.endDate ?? null, ours?.extendedEnd ?? null);
  // Only the statuses seen so far are understood; any other one is "not known", not "not submitted".
  const status = track?.endReportStatus ?? null;
  const endReport =
    status && END_REPORT_STATUSES.has(status)
      ? { submitted: status === "SUBMITTED", inDefault: status === "DEFAULT", on: track!.endReportOn }
      : null;
  const byStatus = track?.qprByStatus ?? null;
  const qpr =
    track?.qprSummary != null
      ? {
          total: track.qprTotal,
          filed: byStatus ? (byStatus.SUBMITTED ?? 0) : null,
          exempt: byStatus ? (byStatus.EXEMPT ?? 0) : null,
          byStatus: byStatus ?? {},
        }
      : null;
  const overdueFilings = ours?.hasDetail ? ours.overdue : null;
  const complaints = track?.complaints ?? null;
  const authorityActions = track?.authorityActions ?? null;
  const penaltyNotices = track?.penaltyNotices ?? null;
  const penaltyAmount = track?.penaltyAmount ?? null;
  const notSubmitted = endReport != null && !endReport.submitted;
  // The open counts are then sent as not known; the flags still give the listed ones.
  const short = track ? listing(track).short : false;
  const cases = track ? caseFlags(track) : [];

  const flags: TrackFlag[] = [];
  const add = (tone: TrackFlag["tone"], text: string) => flags.push({ tone, text });
  const addCases = (tone: TrackFlag["tone"]) => flags.push(...cases.filter((f) => f.tone === tone));

  if (endReport?.inDefault) add("problem", "End report in default");
  else if (notSubmitted && endDate && endDate < today) add("problem", "End date passed, no end report");
  if (overdueFilings) add("problem", plural(overdueFilings, "overdue filing"));
  addCases("problem");

  addCases("watch");
  if (notSubmitted && !endReport.inDefault && endDate && endDate >= today && endDate <= watchUntil)
    add("watch", `End date within ${WATCH_MONTHS} months, no end report`);

  // Missing is never "ok" (PRODUCT.md principle 2).
  if (!track) add("unknown", "GujRERA track record not saved for this project");
  else {
    if (!endReport) add("unknown", "End report status not known");
    else if (notSubmitted && !endReport.inDefault && !endDate) add("unknown", "End date not known");
    addCases("unknown");
  }

  const has = (tone: TrackFlag["tone"]) => flags.some((f) => f.tone === tone);
  const risk: TrackRisk = has("problem") ? "problem" : has("watch") ? "watch" : has("unknown") ? "unknown" : "ok";
  const openComplaints = short ? null : (track?.openComplaints ?? null);
  const openAuthorityActions = short ? null : (track?.openAuthorityActions ?? null);

  return {
    id: link.projectId,
    name: clean(link.projectName),
    regNo: link.regNo,
    inDb: ours != null,
    promoterId: link.projectPromoterId,
    promoterName: link.projectPromoterName ? clean(link.projectPromoterName) : null,
    startDate: track?.startDate ?? null,
    endDate,
    endReport,
    qpr,
    overdueFilings,
    complaints,
    openComplaints,
    authorityActions,
    openAuthorityActions,
    penaltyNotices,
    penaltyAmount,
    risk,
    flags,
  };
}

