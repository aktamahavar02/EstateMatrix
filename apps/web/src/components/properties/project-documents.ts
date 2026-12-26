import { fmtDate, type ProjectDetail } from "./detail";

/** The filed PDFs worth reading in the page, in GujRERA's labels, with what each tells a buyer. */
const PAPERS = [
  {
    label: "Approved building / plotting plan",
    name: "Approved plans",
    about: "The sanctioned floor plans: what was approved, which can differ from the brochure",
  },
  { label: "Project specification", name: "Specification", about: "Flooring, fittings and services the developer filed" },
  {
    label: "Sale agreement format",
    name: "Sale agreement",
    about: "The draft agreement buyers sign: delay, penalty and cancellation terms",
  },
  { label: "Approved layout plan", name: "Layout plan", about: "The site layout: blocks, roads, open space and amenity plots" },
  { label: "Title report", name: "Title report", about: "Who owns the land, and how the title passed to the developer" },
  {
    label: "Title clearance certificate",
    name: "Title clearance",
    about: "A lawyer's certificate that the land's title is clear",
  },
] as const;

export const documentGroups = ["Brochure", "Plans & specifications", "Legal", "Approvals", "Compliance"] as const;
export type DocumentGroup = typeof documentGroups[number];

export type ProjectDocument = {
  group: DocumentGroup;
  name: string;
  label: string;
  detail?: string;
  uid: string | null;
};

function groupFor(label: string): DocumentGroup {
  switch (label) {
    case "Brochure":
      return "Brochure";
    case "Approved layout plan":
    case "Approved building / plotting plan":
    case "Infrastructure plan":
    case "Project specification":
    case "Area development":
      return "Plans & specifications";
    case "Title report":
    case "Title clearance certificate":
    case "Land documents & location":
    case "Sale agreement format":
    case "Allotment letter format":
    case "Encumbrance certificate":
    case "Property card":
      return "Legal";
    case "Declaration (Form B)":
      return "Compliance";
    default:
      // Other labels come from the authority's NOC entries, including block-specific approvals.
      return "Approvals";
  }
}

type Records = Pick<ProjectDetail, "docs" | "permissions" | "filings" | "annual" | "certifiedBy" | "certificateUid">;

export function projectDocuments(d: Records): ProjectDocument[] {
  const entries: ProjectDocument[] = d.docs.map(({ label, uid }) => {
    const paper = PAPERS.find((p) => p.label === label);
    return { group: groupFor(label), name: paper?.name ?? label, label, uid, detail: paper?.about };
  });
  if (d.certificateUid && !entries.some((x) => x.uid === d.certificateUid)) {
    entries.push({ group: "Approvals", name: "Registration certificate", label: "Registration certificate", uid: d.certificateUid });
  }
  for (const p of [...d.permissions].sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""))) {
    entries.push({
      group: "Approvals",
      label: "Building use permission",
      name: ["BU permission", p.block].filter(Boolean).join(" · "),
      detail: [p.date && fmtDate(p.date), p.number && `Certificate no. ${p.number}`].filter(Boolean).join(" · "),
      uid: p.pdf,
    });
  }
  const roles = [["architect", "Architect"], ["engineer", "Engineer"], ["ca", "CA"], ["form8", "Form 8"]] as const;
  for (const f of d.filings) {
    const detail = [f.type, f.date && fmtDate(f.date)].filter(Boolean).join(" · ");
    const files = roles.filter(([key]) => f[key]);
    for (const [key, label] of files) {
      entries.push({ group: "Compliance", name: label === "Form 8" ? label : `${label} certificate`, label, uid: f[key], detail });
    }
    // Keep filing dates and approval records visible even when a PDF is missing.
    if (!files.length) entries.push({ group: "Compliance", name: f.type, label: f.type, detail: fmtDate(f.date), uid: null });
  }
  const architect = d.certifiedBy.architect;
  if (architect?.pdf && !entries.some((x) => x.uid === architect.pdf)) {
    entries.push({ group: "Compliance", name: "Architect certificate", label: "Form 1", uid: architect.pdf, detail: architect.name });
  }
  for (const a of d.annual) {
    if (a.pdf) entries.push({
      group: "Compliance", name: `Annual audit report · ${a.year}`, label: "Form 5", uid: a.pdf,
      detail: a.submittedOn ? fmtDate(a.submittedOn) : undefined,
    });
  }
  // A shared file may cover several blocks or quarters. Preserve those distinct
  // records while collapsing identical links returned twice for the same filing.
  const seen = new Set<string>();
  return entries.filter((entry) => {
    if (!entry.uid) return true;
    const key = JSON.stringify([entry.uid, entry.name, entry.detail]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function initialDocument(entries: ProjectDocument[], section?: string | null) {
  if (section === "papers") {
    return PAPERS.map((p) => entries.find((x) => x.label === p.label && x.uid)).find(Boolean)
      ?? entries.find((x) => x.label === "Building use permission" && x.uid);
  }
  if (section == null || section === "documents" || section === "brochure") {
    return entries.find((x) => x.label === "Brochure" && x.uid);
  }
  const label = section === "layout" ? "Approved layout plan"
    : section === "registration" ? "Registration certificate" : null;
  return entries.find((x) => x.label === label && x.uid);
}
