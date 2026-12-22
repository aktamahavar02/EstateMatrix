export const VISIT_STATUSES = ["Interested", "Visit planned", "Visited", "Rejected"] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];
export type ShortlistEntry = { note: string; status: VisitStatus | null };
