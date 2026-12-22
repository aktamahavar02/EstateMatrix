"use client";
import { ToggleGroup, ToggleGroupItem } from "@niveshghar/ui/components/toggle-group";
import {
  createPopoverHandle, Popover, PopoverClose, PopoverContent, PopoverTitle, PopoverTrigger,
} from "@niveshghar/ui/components/popover";
import { createTooltipHandle, Tooltip, TooltipContent, TooltipTrigger } from "@niveshghar/ui/components/tooltip";
import { DetailColumns } from "./detail-columns";
import dynamic from "next/dynamic";
import { fetchDetail } from "@niveshghar/api/rera/detail-fetch";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niveshghar/ui/components/card";
import { MetricBar } from "@/components/metric-bar";
import { Separator } from "@niveshghar/ui/components/separator";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niveshghar/ui/components/select";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import { cn } from "@niveshghar/ui/lib/utils";
import { CheckIcon, DownloadIcon, FileTextIcon, GlobeIcon, LogInIcon, MailIcon, MapPinIcon, PhoneIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { useQuery } from "@tanstack/react-query";

import type { AreaUnit } from "@niveshghar/api/preferences";

import { websiteHref } from "@niveshghar/api/rera/format";
import { formatArea, inrCompact } from "./constants";
import { useAreaUnit } from "./use-area-unit";
import { authClient } from "@/lib/auth-client";
import { loginHref } from "@/lib/login-redirect";
import { queryClient, trpc, trpcClient } from "@/utils/trpc";

import { filingSummary, fmtDate, type ProjectDetail, type Quarter } from "./detail";
import { photoUrl } from "./photos";
import { PdfPages } from "./pdf-pages";
import type { Property } from "./types";

export type DetailState = {
  auth: "pending" | "signed-in" | "signed-out";
  /** `undefined` while loading, `null` if there is no copy and none could be fetched. */
  detail: ProjectDetail | null | undefined;
  /** The browser is fetching from GujRERA right now. */
  refreshing: boolean;
  /** The last fetch from GujRERA failed: with a saved copy, that copy is shown. */
  refreshFailed: boolean;
  /** Try GujRERA again after a failure. */
  retry: () => void;
};

/**
 * The full project view, for signed-in users only. The server returns its saved copy and says whether it
 * is due. If so, this browser fetches from GujRERA (the server cannot reach it) and submits the result,
 * so everyone else gets the fresh copy for the next week.
 */
export function useDetail(p: Property): DetailState {
  const { data: session, isPending } = authClient.useSession();
  const signedIn = !!session;
  const view = useQuery({
    ...trpc.rera.detail.queryOptions({ id: p.id }),
    enabled: signedIn,
    staleTime: 5 * 60_000,
    retry: 1,
  });
  const refresh = useQuery({
    queryKey: ["rera-refresh", p.id],
    enabled: signedIn && !!view.data?.needsRefresh,
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
    queryFn: async () => {
      const data = await fetchDetail(p.id, null);
      if (!data)
        throw new Error(
          "Could not reach GujRERA for the latest project details",
        );
      const { outcome } = await trpcClient.rera.submitDetail.mutate({
        id: p.id,
        data,
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: trpc.rera.detail.queryKey({ id: p.id }),
        }),
        queryClient.invalidateQueries({
          queryKey: trpc.rera.basic.queryKey({ id: p.id }),
        }),
        queryClient.invalidateQueries({ queryKey: trpc.rera.sales.queryKey({ id: p.id }) }),
      ]);
      return outcome;
    },
  });

  if (isPending)
    return {
      auth: "pending",
      detail: undefined,
      refreshing: false,
      refreshFailed: false,
      retry: () => {},
    };
  // Cached data may outlive a sign-out, so never read it unless signed in.
  if (!signedIn)
    return {
      auth: "signed-out",
      detail: undefined,
      refreshing: false,
      refreshFailed: false,
      retry: () => {},
    };

  const saved = view.data?.detail ?? null;
  const fetching =
    view.isPending || (!!view.data?.needsRefresh && refresh.isFetching);
  return {
    auth: "signed-in",
    detail: saved ?? (fetching ? undefined : null),
    refreshing: refresh.isFetching || (view.isError && view.isFetching),
    // Loading the saved copy can fail too; it then needs the same Retry as a failed GujRERA fetch.
    refreshFailed: refresh.isError || (view.isError && !view.isFetching),
    retry: () => void (view.isError ? view.refetch() : refresh.refetch()),
  };
}

export function LoginPrompt({
  className,
  title = "Log in to see more details",
  description = "Stage-wise progress, RERA compliance, promoter, documents and unit-wise booking are available after you log in.",
}: {
  title?: string;
  description?: string;
  className?: string;
}) {
  const pathname = usePathname();
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>
        <Button size="sm" nativeButton={false} render={<Link href={loginHref(pathname)} />}>
          <LogInIcon data-icon="inline-start" />
          Log in
        </Button>
      </CardContent>
    </Card>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  );
}

const pct = (n: number | null) =>
  n == null ? "—" : `${Math.round(n * 10) / 10}%`;

/** Placeholder for one card. It is a single grid item, so it lines up with the real cards around it. */
export function CardSkeleton({
  rows = 3,
  className,
}: {
  rows?: number;
  className?: string;
}) {
  return (
    <Card className={className} aria-hidden>
      <CardHeader>
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-3.5 w-48 max-w-full" />
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

function Unavailable() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Details unavailable</CardTitle>
        <CardDescription>
          GujRERA did not return the full project view. Use Retry at the top of the page, or try again later.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}

function FileLink({
  uid,
  children,
}: {
  uid: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={photoUrl(uid)}
      target="_blank"
      rel="noreferrer"
      // GujRERA serves these as downloads, so say so rather than promise a preview.
      title="Downloads the file from GujRERA"
      className="inline-flex items-center gap-1 text-xs text-primary underline-offset-4 hover:underline max-md:min-h-10"
    >
      <FileTextIcon className="size-3" />
      {children}
      <DownloadIcon className="size-3" aria-hidden />
    </a>
  );
}

/* ------------------------------------------------------------------ Summary */

export function SummaryExtras({ d }: { d: ProjectDetail | null | undefined }) {
  const unit = useAreaUnit();
  if (d === undefined) {
    return (
      <>
        <CardSkeleton rows={2} />
        <CardSkeleton rows={2} />
      </>
    );
  }
  if (d === null) return null;
  const hasAmenities = d.amenities.length > 0;
  return (
    <>
      {hasAmenities && (
        <Card>
          <CardHeader>
            <CardTitle>Common amenities</CardTitle>
            <CardDescription>Declared by the promoter</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {d.amenities.map((a) => (
              <Badge key={a.label} variant="secondary">
                {a.label}
              </Badge>
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Project details</CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-1.5">
            {d.status && <Badge variant="secondary">{d.status}</Badge>}
            {d.affordable === "YES" && (
              <Badge variant="outline">Affordable housing</Badge>
            )}
            {d.authority && (
              <Badge variant="outline">Plan: {d.authority}</Badge>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-4">
            <Row label="Start date">{fmtDate(d.start)}</Row>
            <Row label="End date">{fmtDate(d.end)}</Row>
            {d.extendedEnd && (
              <Row label="Extended end date">{fmtDate(d.extendedEnd)}</Row>
            )}
            <Row label="Land area">{formatArea(d.land.total, unit)}</Row>
            <Row label="Open area">{formatArea(d.land.open, unit)}</Row>
            <Row label="Covered area">{formatArea(d.land.covered, unit)}</Row>
            <Row label="Total carpet area">
              {formatArea(d.land.carpet, unit)}
            </Row>
            <Row label="Blocks">{d.blockCount ?? "—"}</Row>
            <Row label="Covered parking">{d.coveredParking ?? "—"}</Row>
            {d.parking.coveredM2 != null && (
              <Row label="Covered parking area">{formatArea(d.parking.coveredM2, unit)}</Row>
            )}
            {d.parking.openM2 != null && (
              <Row label="Open parking area">{formatArea(d.parking.openM2, unit)}</Row>
            )}
            {d.parking.forSale != null && (
              <Row label="Parking for sale">{d.parking.forSale}</Row>
            )}
          </dl>
        </CardContent>
      </Card>

      {d.landRecords && <LandRecords r={d.landRecords} />}
    </>
  );
}

/** The numbers a buyer's lawyer looks the land up by. */
function LandRecords({ r }: { r: NonNullable<ProjectDetail["landRecords"]> }) {
  const rows: [string, string | null][] = [
    ["Taluka", r.taluka],
    ["Village (moje)", r.village],
    ["Town planning scheme", r.tpScheme],
    ["Final plot no.", r.finalPlotNo],
    ["Revenue survey no.", r.revenueSurveyNo],
    ["City survey no.", r.citySurveyNo],
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Land records</CardTitle>
        <CardDescription>As filed with GujRERA, for checking title at the revenue office</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-2 gap-4">
          {rows
            .filter(([, v]) => v)
            .map(([label, v]) => (
              <Row key={label} label={label}>
                <span className="break-words">{v}</span>
              </Row>
            ))}
        </dl>
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- Plans & papers */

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

/** The Plans & papers button for building use permissions, one PDF per block. */
const BU = "Building use permission";

/**
 * Bytes received per file, outside React: a download keeps running in the query cache when the tab unmounts, and
 * the remounted tab must still see its count. GujRERA streams files chunked with no Content-Length, so the total
 * is unknown and only the count can be shown.
 */
const pdfBytes = new Map<string, number>();
const pdfListeners = new Set<() => void>();
const subscribePdfBytes = (fn: () => void) => {
  pdfListeners.add(fn);
  return () => void pdfListeners.delete(fn);
};

// A PDF query holds an object URL; give it back when the cache drops the query.
queryClient.getQueryCache().subscribe((e) => {
  if (e.type === "removed" && e.query.queryKey[0] === "gujrera-pdf" && typeof e.query.state.data === "string") {
    URL.revokeObjectURL(e.query.state.data);
  }
});

/**
 * A filed PDF shown in the page. GujRERA's file URL cannot be framed (X-Frame-Options: SAMEORIGIN) and is sent as a
 * download, but it allows cross-origin fetches, so the browser fetches the file and frames a local copy. The file
 * downloads when this mounts, once per page visit.
 */
function PdfView({ uid, title, className }: { uid: string; title: string; className: string }) {
  const loaded = useSyncExternalStore(subscribePdfBytes, () => pdfBytes.get(uid) ?? 0, () => 0);
  const pdf = useQuery({
    queryKey: ["gujrera-pdf", uid],
    staleTime: Infinity,
    queryFn: async () => {
      const res = await fetch(photoUrl(uid));
      if (!res.ok || !res.body) throw new Error(`GujRERA answered ${res.status}`);
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let bytes = 0;
      for (const reader = res.body.getReader(); ; ) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        bytes += value.byteLength;
        pdfBytes.set(uid, bytes);
        for (const fn of pdfListeners) fn();
      }
      // The response says application/pdf but as an attachment; a typed Blob lets the frame preview it. The object
      // URL lives as long as the query (revoked above), so a cached file shows at once, with no loader flash.
      return URL.createObjectURL(new Blob(chunks, { type: "application/pdf" }));
    },
  });

  if (pdf.isError) {
    return (
      <p className="text-sm text-muted-foreground">GujRERA did not send this file. Use Download, or try again later.</p>
    );
  }
  if (!pdf.data) {
    return (
      <div className="relative">
        <Skeleton className={className} />
        <p
          role="status"
          className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground tabular-nums"
        >
          {loaded ? `Loading from GujRERA… ${(loaded / 1048576).toFixed(1)} MB` : "Connecting to GujRERA…"}
        </p>
      </div>
    );
  }
  return <PdfPages url={pdf.data} title={title} className={className} />;
}

/** The Brochure tab. */
export function BrochureCard({ d, locked }: { d: ProjectDetail | null | undefined; locked: boolean }) {
  if (locked) {
    return <LoginPrompt className="lg:col-span-2" description="The developer's brochure is available after you log in." />;
  }
  if (d === undefined) return <CardSkeleton className="lg:col-span-2" rows={6} />;
  const uid = d?.docs.find((x) => x.label === "Brochure")?.uid;
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Brochure</CardTitle>
        <CardDescription>The developer's marketing brochure, as filed on GujRERA</CardDescription>
        {uid && (
          <CardAction>
            <FileLink uid={uid}>Download</FileLink>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {uid ? (
          <PdfView uid={uid} title="Brochure" className="h-[75vh] w-full" />
        ) : (
          <p className="text-sm text-muted-foreground">No brochure is filed for this project.</p>
        )}
      </CardContent>
    </Card>
  );
}

/** Plans & papers: the filed PDFs other than the brochure, one at a time. */
export function PapersTab({ d }: { d: ProjectDetail | null | undefined }) {
  // Building use permissions: one per block, issued as blocks finish. Newest first; picked by block below.
  const permits = (d?.permissions ?? [])
    .flatMap((x) => (x.pdf ? [{ ...x, pdf: x.pdf }] : []))
    .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
  const [block, setBlock] = useState(0);
  const permit = permits[Math.min(block, permits.length - 1)];
  const papers = [
    ...PAPERS.flatMap((x) => {
      const uid = d?.docs.find((doc) => doc.label === x.label)?.uid;
      return uid ? [{ label: x.label as string, name: x.name as string, about: x.about as string, uid }] : [];
    }),
    ...(permit
      ? [
          {
            label: BU,
            name: "BU permission",
            about: `Permission to occupy ${permit.block || "the block"}${permit.date ? `, issued ${fmtDate(permit.date)}` : ""}`,
            uid: permit.pdf,
          },
        ]
      : []),
  ];
  const [picked, setPicked] = useState<string | null>(null);
  const paper = papers.find((x) => x.label === picked) ?? papers[0];

  if (d === undefined) return <CardSkeleton className="lg:col-span-2" rows={6} />;
  if (d === null) return <Unavailable />;
  if (!paper) {
    return (
      <Card className="lg:col-span-2">
        <CardContent>
          <p className="text-sm text-muted-foreground">None of these documents is filed for this project.</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>{paper.name}</CardTitle>
        <CardDescription>{paper.about}, as filed on GujRERA</CardDescription>
        <CardAction>
          <FileLink uid={paper.uid}>Download</FileLink>
        </CardAction>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Document">
          {papers.map((x) => (
            <Button
              key={x.label}
              size="sm"
              variant={x.label === paper.label ? "secondary" : "outline"}
              aria-pressed={x.label === paper.label}
              className="max-md:h-10"
              onClick={() => setPicked(x.label)}
            >
              {x.name}
            </Button>
          ))}
        </div>
        {paper.label === BU && permits.length > 1 && (
          <Select
            value={String(permits.indexOf(permit))}
            onValueChange={(v) => setBlock(Number(v))}
            items={permits.map((x, i) => ({ value: String(i), label: x.block || `Permission ${i + 1}` }))}
          >
            <SelectTrigger className="w-full sm:w-72" aria-label="Block">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {permits.map((x, i) => (
                  <SelectItem key={`${x.pdf}-${i}`} value={String(i)}>
                    {x.block || `Permission ${i + 1}`}
                    {x.date ? ` · ${fmtDate(x.date)}` : ""}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        )}
        <PdfView key={paper.uid} uid={paper.uid} title={paper.name} className="h-[75vh] w-full" />
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- Documents */

/** Long lists (one entry per block, up to hundreds) show this many until asked for all. */
const LIST_SHOWN = 8;

/** Documents: the project's own files, then NOCs, which can run to one per block. */
const DOCS_SHOWN = 20;

export function DocumentsTab({ d }: { d: ProjectDetail | null | undefined }) {
  const [allPermissions, setAllPermissions] = useState(false);
  const [allDocs, setAllDocs] = useState(false);
  if (d === undefined) {
    return (
      <>
        <CardSkeleton rows={3} />
        <CardSkeleton rows={3} />
      </>
    );
  }
  if (d === null) return <Unavailable />;
  return (
    <>
      {d.docs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Project documents</CardTitle>
            <CardDescription>Public files on GujRERA</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <ul className="flex flex-col gap-2">
              {(allDocs ? d.docs : d.docs.slice(0, DOCS_SHOWN)).map((x) => (
                <li
                  key={x.uid}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <span className="min-w-0 break-words">{x.label}</span>
                  <FileLink uid={x.uid}>Download</FileLink>
                </li>
              ))}
            </ul>
            {d.docs.length > DOCS_SHOWN && (
              <Button
                variant="outline"
                size="sm"
                className="self-start max-md:h-10"
                aria-expanded={allDocs}
                onClick={() => setAllDocs(!allDocs)}
              >
                {allDocs ? "Show fewer" : `Show all ${d.docs.length} documents`}
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {d.filings.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Certificates</CardTitle>
            <CardDescription>
              Architect, engineer and CA certificates per filing
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <CertifiedBy c={d.certifiedBy} />
            <ul className="flex flex-col divide-y">
              {d.filings.map((f, i) => (
                <li
                  key={`${f.type}-${i}`}
                  className="flex flex-col gap-1 py-2 first:pt-0 last:pb-0"
                >
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium">{f.type}</span>
                    <span className="text-xs text-muted-foreground">
                      {fmtDate(f.date)}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 gap-y-1">
                    {f.architect && (
                      <FileLink uid={f.architect}>Architect</FileLink>
                    )}
                    {f.engineer && (
                      <FileLink uid={f.engineer}>Engineer</FileLink>
                    )}
                    {f.ca && <FileLink uid={f.ca}>CA</FileLink>}
                    {f.form8 && <FileLink uid={f.form8}>Form 8</FileLink>}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {d.permissions.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Building use permission</CardTitle>
            <CardDescription>Occupation / BU certificate</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {(allPermissions ? d.permissions : d.permissions.slice(0, LIST_SHOWN)).map((x, i) => (
              // Blocks can be blank or repeated in the filings.
              <div key={`${x.block}-${i}`} className="flex flex-col gap-2">
                <dl className="grid grid-cols-2 gap-4">
                  <Row label="Block">{x.block || "—"}</Row>
                  <Row label="Received on">{fmtDate(x.date)}</Row>
                </dl>
                {x.number && (
                  <Row label="Certificate no.">
                    {
                      <span className="break-all font-mono text-xs">
                        {x.number}
                      </span>
                    }
                  </Row>
                )}
                {x.pdf && <FileLink uid={x.pdf}>Certificate</FileLink>}
              </div>
            ))}
            {d.permissions.length > LIST_SHOWN && (
              <Button
                variant="outline"
                size="sm"
                className="self-start max-md:h-10"
                aria-expanded={allPermissions}
                onClick={() => setAllPermissions(!allPermissions)}
              >
                {allPermissions ? "Show fewer" : `Show all ${d.permissions.length} blocks`}
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </>
  );
}

/** Who signed the latest progress certificates, and when they last saw the site. */
function CertifiedBy({ c }: { c: ProjectDetail["certifiedBy"] }) {
  if (!c.architect && !c.engineer) return null;
  return (
    <>
      <dl className="grid grid-cols-2 gap-4">
        {c.architect && (
          <Row label="Architect (Form 1)">
            <span className="flex flex-col gap-0.5">
              {c.architect.name}
              <span className="text-xs text-muted-foreground">
                {[
                  c.architect.coaRegNo && `COA ${c.architect.coaRegNo}`,
                  c.architect.visitedOn && `site visit ${fmtDate(c.architect.visitedOn)}`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </span>
              {c.architect.pdf && <FileLink uid={c.architect.pdf}>Certificate</FileLink>}
            </span>
          </Row>
        )}
        {c.engineer && (
          <Row label="Engineer (Form 2)">
            <span className="flex flex-col gap-0.5">
              {c.engineer.name}
              <span className="text-xs text-muted-foreground">
                {c.engineer.visitedOn ? `site visit ${fmtDate(c.engineer.visitedOn)}` : "—"}
              </span>
            </span>
          </Row>
        )}
      </dl>
      <Separator />
    </>
  );
}

/** The account buyers' money must be paid into. Kept apart so it can follow the documents. */
export function BankCard({ d }: { d: ProjectDetail }) {
  if (!d.collectionBank) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Collection bank</CardTitle>
        <CardDescription>RERA designated account</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <dl className="grid grid-cols-2 gap-4">
          <Row label="Bank">{d.collectionBank.bank}</Row>
          <Row label="Branch">{d.collectionBank.branch ?? "—"}</Row>
          <Row label="IFSC">
            <span className="font-mono text-xs">
              {d.collectionBank.ifsc ?? "—"}
            </span>
          </Row>
          <Row label="Account no.">
            <span className="font-mono text-xs">
              {d.collectionBank.account ?? "—"}
            </span>
          </Row>
        </dl>
        {d.collectionBank.name && (
          <Row label="Account holder">{d.collectionBank.name}</Row>
        )}
        {d.reraAccount && (
          <>
            <Separator />
            <dl className="grid grid-cols-3 gap-4">
              <Row label="Deposited">{inrCompact(d.reraAccount.deposit)}</Row>
              <Row label="Withdrawn">
                {inrCompact(d.reraAccount.withdrawal)}
              </Row>
              <Row label="Balance">{inrCompact(d.reraAccount.balance)}</Row>
            </dl>
            {d.reraAccount.to && (
              <p className="text-xs text-muted-foreground">
                Project account statement to {fmtDate(d.reraAccount.to)}
              </p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

/* ---------------------------------------------------------------- Promoters */

function People({
  title,
  list,
}: {
  title: string;
  list: ProjectDetail["architects"];
}) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h3>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Not available</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {list.map((x, i) => (
            <li key={`${x.name}-${i}`} className="flex flex-col text-sm">
              <span className="font-medium">{x.name}</span>
              <span className="text-xs text-muted-foreground">
                {[
                  x.reg && `Reg. ${x.reg}`,
                  x.years && `${x.years} yrs experience`,
                ]
                  .filter(Boolean)
                  .join(" · ") || "—"}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Name, status and the problems the developer declared: delays, court cases, unpaid dues. */
export function PreviousProjectLine({ x }: { x: ProjectDetail["previous"][number] }) {
  const delayed = x.status === "Delay";
  return (
    <>
      <span className="flex items-start justify-between gap-2">
        {x.projectId ? (
          <Link href={`/projects/${x.projectId}`} className="font-medium underline-offset-4 hover:underline">
            {x.name}
          </Link>
        ) : (
          <span className="font-medium">{x.name}</span>
        )}
        {x.status && (
          <Badge variant={delayed ? "destructive" : "outline"} className="shrink-0">
            {delayed ? "Delayed" : x.status}
          </Badge>
        )}
      </span>
      {x.address && <span className="text-xs text-muted-foreground">{x.address}</span>}
      {(x.expectedCompletion || x.monthsDelayed || x.description) && (
        <span className="text-xs text-muted-foreground">
          {[
            x.description,
            x.expectedCompletion && `due ${fmtDate(x.expectedCompletion)}`,
            x.monthsDelayed && `${x.monthsDelayed} months late`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </span>
      )}
      {(x.casesPending || x.paymentPending || x.completionCertUid) && (
        <span className="flex flex-wrap items-center gap-1.5 pt-0.5">
          {x.casesPending && <Badge variant="destructive">Court cases pending</Badge>}
          {x.paymentPending && <Badge variant="destructive">Payment dues pending</Badge>}
          {x.completionCertUid && <FileLink uid={x.completionCertUid}>Completion certificate</FileLink>}
        </span>
      )}
      {x.caseDetails && <span className="text-xs text-muted-foreground">Cases: {x.caseDetails}</span>}
    </>
  );
}

/** What the firm said about itself when registering. */
export function DeclaredFacts({ p }: { p: NonNullable<ProjectDetail["promoter"]>["declared"] }) {
  const href = p.website ? websiteHref(p.website) : null;
  const rows: [string, React.ReactNode][] = [];
  if (p.groupName) rows.push(["Group", p.groupName]);
  if (p.experienceYears != null) rows.push(["Years in Gujarat", p.experienceYears]);
  if (p.projects != null)
    rows.push([
      "Projects to date",
      [`${p.projects}`, p.completed != null && `${p.completed} completed`, p.ongoing != null && `${p.ongoing} ongoing`]
        .filter(Boolean)
        .join(" · "),
    ]);
  if (href)
    rows.push([
      "Website",
      <a key="w" href={href} target="_blank" rel="noreferrer nofollow" className="break-all text-primary underline-offset-4 hover:underline">
        {p.website}
      </a>,
    ]);
  if (rows.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs text-muted-foreground">Declared by the developer, not verified by GujRERA</p>
      <dl className="grid grid-cols-2 gap-4">
        {rows.map(([label, v]) => (
          <Row key={label} label={label}>
            {v}
          </Row>
        ))}
      </dl>
    </div>
  );
}

/** How to reach the developer: the firm's registered phone and email, its website and its office address. */
export function ContactCard({ d, className }: { d: ProjectDetail | null | undefined; className?: string }) {
  if (d === undefined) return <CardSkeleton rows={2} className={className} />;
  const pr = d?.promoter;
  if (!pr) return null;
  const web = pr.declared.website ? websiteHref(pr.declared.website) : null;
  const lines: [React.ReactNode, React.ReactNode][] = [];
  if (pr.phone)
    lines.push([<PhoneIcon key="i" />, <a key="v" href={`tel:+91${pr.phone}`}>+91 {pr.phone.replace(/^(\d{5})/, "$1 ")}</a>]);
  if (pr.email) lines.push([<MailIcon key="i" />, <a key="v" href={`mailto:${pr.email}`} className="break-all">{pr.email}</a>]);
  if (web)
    lines.push([
      <GlobeIcon key="i" />,
      <a key="v" href={web} target="_blank" rel="noreferrer nofollow" className="break-all">
        {pr.declared.website}
      </a>,
    ]);
  if (pr.address) lines.push([<MapPinIcon key="i" />, <span key="v">{pr.address}</span>]);
  if (lines.length === 0) return null;
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>Contact the developer</CardTitle>
        <CardDescription>{pr.name} · as registered with GujRERA</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2.5 text-sm">
          {lines.map(([icon, value], i) => (
            <li key={i} className="flex items-start gap-2.5 [&_a]:text-primary [&_a]:underline-offset-4 [&_a:hover]:underline [&_svg]:mt-0.5 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground">
              {icon}
              {value}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

export function PromotersTab({ d }: { d: ProjectDetail | null | undefined }) {
  if (d === undefined) {
    return (
      <>
        <CardSkeleton rows={3} />
        <CardSkeleton rows={2} />
        <CardSkeleton rows={4} className="lg:col-span-2" />
      </>
    );
  }
  if (d === null) return <Unavailable />;
  const pr = d.promoter;
  return (
    <>
      {d.previous.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Promoter’s earlier projects</CardTitle>
            <CardDescription>
              Declared in the registration filing
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {d.previous.map((x, i) => (
                <li
                  key={`${x.name}-${i}`}
                  className="flex flex-col gap-0.5 text-sm"
                >
                  <PreviousProjectLine x={x} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {pr && (
        <Card>
          <CardHeader>
            <CardTitle>{pr.name ?? "Promoter"}</CardTitle>
            <CardDescription className="flex flex-wrap items-center gap-1.5">
              {pr.type && <Badge variant="secondary">{pr.type}</Badge>}
              {pr.status && <Badge variant="outline">{pr.status}</Badge>}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {pr.address && <Row label="Office address">{pr.address}</Row>}
            <dl className="grid grid-cols-2 gap-4">
              <Row label="Incorporated">{fmtDate(pr.incorporated)}</Row>
              <Row label="Registered on RERA">{fmtDate(pr.registered)}</Row>
            </dl>
            <DeclaredFacts p={pr.declared} />
          </CardContent>
        </Card>
      )}

      {pr?.signatory && (
        <Card>
          <CardHeader>
            <CardTitle>Authorised signatory</CardTitle>
            <CardDescription>
              The person who signs for the developer with GujRERA.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm">{pr.signatory}</p>
          </CardContent>
        </Card>
      )}

      <Card className="lg:col-span-2">
        <CardHeader>
          <CardTitle>Project professionals</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <People title="Architects" list={d.architects} />
          <Separator />
          <People title="Engineers" list={d.engineers} />
          <Separator />
          <People title="Contractors" list={d.contractors} />
          <Separator />
          <People title="Agents" list={d.agents} />
        </CardContent>
      </Card>
    </>
  );
}

/* ------------------------------------------------------- Progress & RERA */

/** `problem` marks a figure a buyer should not miss, `watch` one to look closer at; `muted` keeps a zero or unknown quiet. */
export function Tile({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "problem" | "watch" | "muted";
}) {
  return (
    <div className={cn("flex flex-col gap-0.5 border bg-background p-2.5", tone === "problem" && "border-destructive/40", tone === "watch" && "border-warning/40")}>
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span
        className={cn(
          "text-lg font-semibold tabular-nums",
          tone === "problem" && "text-destructive",
          tone === "watch" && "text-warning",
          tone === "muted" && "text-muted-foreground",
        )}
      >
        {value}
      </span>
      {hint && (
        <span className="text-[11px] text-muted-foreground">{hint}</span>
      )}
    </div>
  );
}

function ProgressHero({ d }: { d: ProjectDetail }) {
  const s = d.scores;
  const overall = s?.overall ?? d.blocks[0]?.progress ?? null;
  if (overall == null) return null;
  const elapsed = s?.timeElapsed ?? null;
  const ahead = elapsed != null ? overall >= elapsed : null;
  return (
    <Card className="min-w-0 self-stretch bg-primary/5 ring-primary/30">
      <CardHeader>
        <CardDescription>Construction progress</CardDescription>
        <CardTitle className="flex items-baseline gap-2 text-3xl font-semibold text-primary">
          {pct(overall)}
          {ahead != null && (
            <Badge
              variant={ahead ? "default" : "destructive"}
              className="align-middle"
            >
              {ahead ? "On / ahead of schedule" : "Behind schedule"}
            </Badge>
          )}
        </CardTitle>
        {s?.label && <CardDescription>{s.label}</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <MetricBar metric="construction" value={overall} label="Construction completed" detail={elapsed == null ? undefined : `${pct(elapsed)} of time elapsed`} />
        <div className="grid grid-cols-3 gap-2">
          <Tile
            label="Time elapsed"
            value={pct(elapsed)}
            hint="of registered period"
          />
          <Tile
            label="Architect cert."
            value={pct(s?.architect ?? null)}
            hint="work done"
          />
          <Tile
            label="Engineer cert."
            value={pct(s?.engineer ?? null)}
            hint="cost basis"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          Self-reported by the promoter and certified by their architect and
          engineer in quarterly filings.
        </p>
      </CardContent>
    </Card>
  );
}

const ProgressArea = dynamic(() => import("@niveshghar/ui/components/progress-area"), {
  ssr: false,
  loading: () => <Skeleton className="h-48 w-full" />,
});

function TrendChart({ points }: { points: ProjectDetail["trend"] }) {
  if (points.length < 2) return null;
  return (
    <Card className="min-w-0 self-stretch">
      <CardHeader>
        <CardTitle>Progress over time</CardTitle>
        <CardDescription>Quarterly construction progress. Dashed lines show planned work.</CardDescription>
      </CardHeader>
      <CardContent>
        <ProgressArea points={points} />
      </CardContent>
    </Card>
  );
}

type Block = ProjectDetail["blocks"][number];

/** "4 floors · 1 lift · 3 of 5 slabs cast", from the architect's certificate. */
function blockFacts(b: Block): string | null {
  const n = (v: number, one: string, many = `${one}s`) => `${v} ${v === 1 ? one : many}`;
  return (
    [
      b.floors ? n(b.floors, "floor") : null,
      b.lifts ? n(b.lifts, "lift") : null,
      b.slabs ? `${b.slabsDone ?? 0} of ${n(b.slabs, "slab")} cast` : null,
    ]
      .filter(Boolean)
      .join(" · ") || null
  );
}

/** Finished after its planned end. ISO dates compare as strings. */
const finishedLate = (s: Block["stages"][number]) =>
  s.done >= 100 && !!s.actualEnd && !!s.end && s.actualEnd > s.end;

function Stages({ d }: { d: ProjectDetail }) {
  const blocks = d.blocks.filter((b) => b.stages.length > 0);
  if (blocks.length === 0) return null;
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Construction stages</CardTitle>
        <CardDescription>
          Work done per stage, with planned dates and, in newer filings, the actual dates the architect certified
        </CardDescription>
      </CardHeader>
      <CardContent className={cn("grid gap-5", blocks.length > 1 && "lg:grid-cols-2")}>
        {blocks.map((b, i) => (
          <div key={`${b.name}-${i}`} className="flex flex-col gap-3">
            {(blocks.length > 1 || b.progress != null) && (
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center justify-between text-sm font-medium">
                  Block {b.name}
                  <span className="tabular-nums text-muted-foreground">
                    {pct(b.progress)}
                  </span>
                </div>
                {blockFacts(b) && (
                  <span className="text-xs text-muted-foreground">{blockFacts(b)}</span>
                )}
              </div>
            )}
            <ol className={cn("gap-8", blocks.length === 1 && "lg:columns-2")}>
              {b.stages.map((s) => (
                <li key={s.label} className="relative flex break-inside-avoid flex-col gap-1 border-l pb-3 pl-4 last:pb-0">
                  <span
                    className={`absolute -left-[5px] top-1 flex size-2.5 items-center justify-center rounded-full border bg-background ${s.done >= 100 ? "border-primary bg-primary" : ""}`}
                  />
                  <div className="flex items-center justify-between gap-2 text-sm">
                    {s.label}
                    <span className="flex items-center gap-1 tabular-nums text-xs text-muted-foreground">
                      {s.done >= 100 && (
                        <CheckIcon className="size-3 text-primary" />
                      )}
                      {s.done}%
                    </span>
                  </div>
                  <MetricBar metric="construction" value={s.done} label={`${b.name} · ${s.label}`} detail={s.end ? `Planned by ${fmtDate(s.end)}` : undefined} />
                  {(s.start || s.end) && (
                    <span className="text-[11px] text-muted-foreground">
                      Planned {fmtDate(s.start)} → {fmtDate(s.end)}
                    </span>
                  )}
                  {(s.actualStart || s.actualEnd) && (
                    <span className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                      Actual {fmtDate(s.actualStart)} → {fmtDate(s.actualEnd)}
                      {finishedLate(s) && <Badge variant="destructive">After planned end</Badge>}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function AmenityProgress({ d }: { d: ProjectDetail }) {
  if (d.amenities.length === 0) return null;
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Common amenities progress</CardTitle>
        <CardDescription>
          {d.commonProgress != null
            ? `${pct(d.commonProgress)} complete overall`
            : "Per amenity"}
        </CardDescription>
      </CardHeader>
      <CardContent className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {d.amenities.map((a) => (
          <div key={a.label} className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-sm">
              {a.label}
              <span className="tabular-nums text-xs text-muted-foreground">
                {a.done}%
              </span>
            </div>
            <MetricBar metric="construction" value={a.done} label={a.label} detail={a.end ? `Planned by ${fmtDate(a.end)}` : undefined} />
            {(a.start || a.end) && (
              <span className="text-[11px] text-muted-foreground">
                Planned {fmtDate(a.start)} → {fmtDate(a.end)}
              </span>
            )}
            {a.remarks && (
              <span className="text-[11px] text-muted-foreground">Architect: {a.remarks}</span>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function Spend({ d }: { d: ProjectDetail }) {
  const f = d.finance;
  const declared = d.cost.total != null || d.cost.land != null;
  if (!f && !declared) return null;
  const share = f?.estimated ? (f.incurred / f.estimated) * 100 : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{f ? "Cost incurred" : "Project cost"}</CardTitle>
        <CardDescription>
          {f
            ? `Engineer-certified spend${f.asOf ? ` as on ${fmtDate(f.asOf)}` : ""}`
            : "Declared by the promoter"}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {f && (
          <>
            {share != null && (
              <MetricBar metric="expenditure" value={share} label="Cost incurred"
                detail={`₹${f.incurred.toLocaleString("en-IN")} of ₹${f.estimated.toLocaleString("en-IN")} estimated`} />
            )}
            <dl className="grid grid-cols-3 gap-4">
              <Row label="Estimated">{inrCompact(f.estimated)}</Row>
              <Row label="Incurred">{inrCompact(f.incurred)}</Row>
              <Row label="Balance">
                {inrCompact(Math.max(0, f.estimated - f.incurred))}
              </Row>
            </dl>
          </>
        )}
        {f && declared && <Separator />}
        {declared && (
          <dl className="grid grid-cols-2 gap-4">
            <Row label="Project cost">{inrCompact(d.cost.total)}</Row>
            <Row label="Land cost">{inrCompact(d.cost.land)}</Row>
          </dl>
        )}
      </CardContent>
    </Card>
  );
}

const Q_STYLE: Record<Quarter["status"], string> = {
  submitted: "bg-primary text-primary-foreground",
  overdue: "bg-destructive text-white",
  upcoming: "border bg-background text-muted-foreground",
  skipped: "bg-muted text-muted-foreground line-through",
};
const Q_LABEL: Record<Quarter["status"], string> = {
  submitted: "Filed",
  overdue: "Overdue",
  upcoming: "Upcoming",
  skipped: "Not required",
};

const quarterText = (x: Quarter) =>
  `${x.name} (${x.period}) — ${Q_LABEL[x.status]}${x.submitted ? `, filed ${fmtDate(x.submitted)}` : x.due ? `, due ${fmtDate(x.due)}` : ""}`;

function Compliance({ d }: { d: ProjectDetail }) {
  const [pickedQuarter, setPickedQuarter] = useState<string | null>(null);
  const q = d.quarters;
  const { filed, overdue, due, annual: annualDone } = filingSummary(d);
  return (
    <Card>
      <CardHeader>
        <CardTitle>RERA compliance</CardTitle>
        <CardDescription>
          Quarterly and annual filings the promoter owes the regulator
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2">
          <Tile label="Quarterly filed" value={`${filed}/${due}`} />
          <Tile label="Annual filed" value={String(annualDone)} />
          <Tile
            label="Overdue"
            value={String(overdue)}
            hint={overdue ? "needs attention" : "none"}
          />
        </div>
        {overdue > 0 && (
          <Badge variant="destructive">
            {overdue} quarterly filing{overdue > 1 ? "s" : ""} overdue
          </Badge>
        )}
        {q.length > 0 && (
          <div className="flex flex-col gap-2">
            <ToggleGroup aria-label="Quarterly filings" className="grid w-full grid-cols-6 gap-1"
              value={pickedQuarter ? [pickedQuarter] : []}
              onValueChange={([name]) => setPickedQuarter(name ?? null)}>
              {q.map((x) => (
                <ToggleGroupItem
                  key={x.name}
                  value={x.name}
                  aria-label={quarterText(x)}
                  title={quarterText(x)}
                  className={cn(
                    "h-7 min-w-0 px-0 text-[10px] hover:opacity-80 max-md:h-10",
                    Q_STYLE[x.status],
                    x.status === "submitted" && "hover:bg-primary hover:text-primary-foreground aria-pressed:bg-primary",
                    x.status === "overdue" && "hover:bg-destructive hover:text-white aria-pressed:bg-destructive",
                    pickedQuarter === x.name && "ring-2 ring-ring ring-offset-1 ring-offset-background",
                  )}
                >
                  {x.name}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p aria-live="polite" className="text-xs text-muted-foreground">
              {(() => {
                const x = q.find((y) => y.name === pickedQuarter);
                return x ? quarterText(x) : "Select a quarter for its dates.";
              })()}
            </p>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
              {(["submitted", "overdue", "upcoming", "skipped"] as const).map(
                (k) => (
                  <span key={k} className="flex items-center gap-1">
                    <span
                      className={`inline-block size-2.5 ${Q_STYLE[k].split(" ")[0]} ${k === "upcoming" ? "border" : ""}`}
                    />
                    {Q_LABEL[k]}
                  </span>
                ),
              )}
            </div>
          </div>
        )}
        {d.status_rows.length > 0 && (
          <>
            <Separator />
            <ul className="flex flex-col divide-y">
              {d.status_rows.map((r, i) => {
                const pdf = d.annual.find((a) => a.year === r.number)?.pdf;
                return (
                  <li
                    key={`${r.type}-${r.number}-${i}`}
                    className="flex items-center justify-between gap-2 py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="flex min-w-0 flex-col">
                      <span>{r.type}</span>
                      <span className="break-all text-xs text-muted-foreground">
                        {r.type === "Registration" ? fmtDate(r.date) : r.number}
                      </span>
                    </span>
                    <span className="flex items-center gap-2">
                      {r.status === "SUBMITTED" || r.type === "Registration" ? (
                        <Badge>
                          {r.type === "Registration" ? "Approved" : "Submitted"}
                        </Badge>
                      ) : (
                        <Badge variant="outline">{r.status ?? "Pending"}</Badge>
                      )}
                      {pdf && <FileLink uid={pdf}>File</FileLink>}
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

type Unit = ProjectDetail["units"][number];

const unitText = (u: Unit, unit: AreaUnit) =>
  [
    `${u.block ? `Block ${u.block} · ` : ""}Unit ${u.flat}`,
    u.usage,
    u.carpet != null ? `Carpet ${formatArea(u.carpet, unit)}` : null,
    u.extra != null ? `Balcony/terrace ${formatArea(u.extra, unit)}` : null,
    u.booked ? `Booked${u.agreementDate ? ` (agreement ${fmtDate(u.agreementDate)})` : ""}` : "Unbooked",
  ]
    .filter(Boolean)
    .join(" · ");

function UnitDetails({ item, unit }: { item: Unit; unit: AreaUnit }) {
  return (
    <PopoverContent side="top" className="max-w-[calc(100vw-2rem)] gap-3 p-3">
      <div className="flex items-center justify-between gap-2">
        <PopoverTitle className="break-words">
          {item.block && `Block ${item.block} · `}Unit {item.flat}
        </PopoverTitle>
        <PopoverClose aria-label="Close unit details" render={<Button variant="ghost" size="icon-sm" />}>
          <XIcon />
        </PopoverClose>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={item.booked ? "default" : "outline"}>{item.booked ? "Booked" : "Unbooked"}</Badge>
        {item.usage}
      </div>
      <dl className="grid grid-cols-[1fr_auto] gap-x-3 gap-y-1.5 text-right tabular-nums [&_dt]:text-left [&_dt]:text-muted-foreground">
        <dt>Carpet area</dt><dd>{formatArea(item.carpet, unit)}</dd>
        {item.extra != null && <><dt>Balcony / terrace</dt><dd>{formatArea(item.extra, unit)}</dd></>}
        {item.booked && item.agreementDate && <><dt>Agreement date</dt><dd>{fmtDate(item.agreementDate)}</dd></>}
      </dl>
    </PopoverContent>
  );
}

/** Unit buttons drawn before "Show all": the 90th percentile project has 258 units. */
const UNITS_SHOWN = 300;

function UnitGrid({ d }: { d: ProjectDetail }) {
  const unit = useAreaUnit();
  // Thousands of units can share the same two overlays. Resolve keys against the latest filing.
  const [tooltip] = useState(() => createTooltipHandle<string>());
  const [popover] = useState(() => createPopoverHandle<string>());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [allUnits, setAllUnits] = useState(false);
  if (d.units.length === 0) return null;
  const keyOf = (u: Unit) => JSON.stringify([u.block, u.flat]);
  const byKey = new Map<string, Unit>();
  const booked = d.units.filter((u) => u.booked).length;
  // Most projects have under 100 units, but some file thousands (4,798 at most): a few hundred buttons show at
  // first, the rest on request, so a big project's page stays quick.
  const limit = allUnits ? d.units.length : UNITS_SHOWN;
  const byBlock = new Map<string, ProjectDetail["units"]>();
  for (const u of d.units.slice(0, limit)) {
    byKey.set(keyOf(u), u);
    const list = byBlock.get(u.block);
    if (list) list.push(u);
    else byBlock.set(u.block, [u]);
  }
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Unit-wise booking</CardTitle>
        <CardDescription>
          {booked} booked · {d.units.length - booked} unbooked · select a unit
          for details
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {[...byBlock].map(([block, units]) => (
          <div key={block} className="flex flex-col gap-1.5">
            {byBlock.size > 1 && (
              <h3 className="text-xs font-medium text-muted-foreground">
                {block ? `Block ${block}` : "Other units"}
              </h3>
            )}
            <div className="flex flex-wrap gap-1">
              {units.map((u) => {
                const key = keyOf(u);
                return (
                  <TooltipTrigger
                    key={key}
                    handle={tooltip}
                    payload={key}
                    delay={250}
                    render={<PopoverTrigger handle={popover} payload={key} />}
                    aria-label={unitText(u, unit)}
                    className={cn(
                      "flex h-6 min-w-9 items-center justify-center px-1 text-[10px] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring max-md:h-8 max-md:min-w-10",
                      u.booked ? "bg-primary text-primary-foreground" : "border bg-background text-muted-foreground",
                      "aria-expanded:ring-2 aria-expanded:ring-ring aria-expanded:ring-offset-1 aria-expanded:ring-offset-background",
                    )}
                  >
                    {u.flat}
                  </TooltipTrigger>
                );
              })}
            </div>
          </div>
        ))}
        {d.units.length > UNITS_SHOWN && (
          <Button
            variant="outline"
            size="sm"
            className="self-start max-md:h-10"
            aria-expanded={allUnits}
            onClick={() => setAllUnits(!allUnits)}
          >
            {allUnits ? `Show first ${UNITS_SHOWN} units` : `Show all ${d.units.length.toLocaleString("en-IN")} units`}
          </Button>
        )}
        <Tooltip handle={tooltip} disabled={detailsOpen}>
          {({ payload }) => {
            const item = payload && byKey.get(payload);
            return item ? <TooltipContent>{unitText(item, unit)}</TooltipContent> : null;
          }}
        </Tooltip>
        <Popover handle={popover} onOpenChange={setDetailsOpen}>
          {({ payload }) => {
            const item = payload && byKey.get(payload);
            return item ? <UnitDetails item={item} unit={unit} /> : null;
          }}
        </Popover>
        <div className="flex gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 bg-primary" />
            Booked
          </span>
          <span className="flex items-center gap-1">
            <span className="inline-block size-2.5 border" />
            Unbooked
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

export function ProgressTab({
  d,
  p,
  sales,
}: {
  d: ProjectDetail | null | undefined;
  p: Property;
  sales: React.ReactNode;
}) {
  if (d === undefined) {
    return (
      <>
        <CardSkeleton rows={3} />
        <CardSkeleton rows={3} />
        <CardSkeleton rows={2} />
        <CardSkeleton rows={2} />
      </>
    );
  }
  if (d === null) return <DetailColumns><Unavailable />{sales}</DetailColumns>;
  const empty =
    !d.scores &&
    d.trend.length === 0 &&
    d.blocks.length === 0 &&
    d.quarters.length === 0 &&
    d.units.length === 0 &&
    d.amenities.length === 0;
  if (empty) {
    return (
      <DetailColumns>
        <Card>
          <CardHeader>
            <CardTitle>No progress filings yet</CardTitle>
            <CardDescription>
              {p.name} has no published progress or compliance data on GujRERA.
            </CardDescription>
          </CardHeader>
        </Card>
        <Spend d={d} />
        {sales}
      </DetailColumns>
    );
  }
  return (
    <>
      {(d.scores?.overall ?? d.blocks[0]?.progress) != null && d.trend.length >= 2 ? (
        <>
          <ProgressHero d={d} />
          <TrendChart points={d.trend} />
        </>
      ) : null}
      <DetailColumns>
        {d.trend.length < 2 && <ProgressHero d={d} />}
        {(d.scores?.overall ?? d.blocks[0]?.progress) == null && <TrendChart points={d.trend} />}
        {sales}
        <Spend d={d} />
        <Compliance d={d} />
      </DetailColumns>
      <UnitGrid d={d} />
      <Stages d={d} />
      <AmenityProgress d={d} />
    </>
  );
}
