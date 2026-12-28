import { COMPLAINT_KINDS, type ComplaintKind } from "@niveshghar/api/developer/types";

import { firstParam } from "@/lib/url-params";

export type ComplaintsListState = { q: string; kind: ComplaintKind };

/** The list's state from the page's query string; anything malformed falls back to the default. */
export function complaintsListState(params: { q?: string | string[]; kind?: string | string[] }): ComplaintsListState {
  const kind = firstParam(params.kind);
  return {
    q: (firstParam(params.q) ?? "").slice(0, 100),
    kind: (COMPLAINT_KINDS as readonly string[]).includes(kind ?? "") ? (kind as ComplaintKind) : "all",
  };
}
