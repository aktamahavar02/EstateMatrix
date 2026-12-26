"use client";
import { DetailBreadcrumb } from "../detail-breadcrumb";
import { Spinner } from "@niveshghar/ui/components/spinner";
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, type CarouselApi } from "@niveshghar/ui/components/carousel";
import { PropertyTypeBadges } from "./property-type-badges";
import { Alert, AlertDescription } from "@niveshghar/ui/components/alert";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@niveshghar/ui/components/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@niveshghar/ui/components/dialog";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@niveshghar/ui/components/empty";
import { MetricBar } from "@/components/metric-bar";
import { Separator } from "@niveshghar/ui/components/separator";
import { Skeleton } from "@niveshghar/ui/components/skeleton";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@niveshghar/ui/components/tabs";
import { cn } from "@niveshghar/ui/lib/utils";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftIcon,
  CopyIcon,
  FileTextIcon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  HardHatIcon,
  IndianRupeeIcon,
  RulerIcon,
  Building2Icon,
  type LucideIcon,
  ExpandIcon,
  MapPinIcon,
  NavigationIcon,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { useBack } from "@/lib/back";
import { replaceParams } from "@/lib/url-params";
import { trpc } from "@/utils/trpc";

import {
  colorFor,
  formatAsOf,
  formatArea,
  hasLocation,
  inrCompact,
  monthsSince,
  OVERDUE_AFTER_MONTHS,
  pricePerArea,
  AREA_UNIT_INFO,
  formatUnitSize,
  soldPercent,
  STALE_AFTER_MONTHS,
} from "./constants";
import { fmtDate, type ProjectDetail } from "./detail";
import {
  CardSkeleton,
  DocumentsTab,
  LoginPrompt,
  UnitsTab,
  ContactCard,
  SummaryExtras,
  useDetail,
} from "./detail-tabs";
import NearbyCard from "./nearby-card";
import type { UnitCategory } from "@niveshghar/api/rera/inventory-types";
import { withUnitCategory } from "./units/inventory-summary";
import { InventoryBreakdown } from "./inventory-breakdown";
import { InsightsTab } from "./insights-tab";
import { Photo } from "./photo";
import { photoUrl } from "./photos";
import TrackRecordCard from "@/components/developers/track-record-card";
import { ScrollToTop } from "@/components/scroll-to-top";

import CompareButton from "./compare-button";
import CostCard, { CostPreview } from "./cost-card";
import HealthCard from "./health-card";
import SaveButton from "./save-button";
import TypeDot from "./type-dot";
import { DetailColumns } from "./detail-columns";

import { rememberProject } from "./recent";
import { useAreaUnit } from "./use-area-unit";
import type { Inventory, ProjectBasic, Property } from "./types";

// Map code runs only in the browser, so it must never render on the server.
const LocationMap = dynamic(() => import("./location-map"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

// Shared with the page skeleton, so nothing jumps when the project arrives.
const MEDIA_HEIGHT = "h-64 lg:h-[360px]";
const FACTS_GRID =
  "grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3 lg:grid-cols-6";
// items-start: a card keeps its own height instead of stretching to a long neighbour.
const PANEL = "grid grid-cols-1 items-start gap-4 pt-4 lg:grid-cols-2";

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

// Keep the filing date attached to the quarterly figures only. A unit list can cover fewer blocks.
function unitSnapshot(units: ProjectDetail["units"]): Inventory | undefined {
  if (!units.length) return undefined;
  const blocks = new Map<string, Inventory["blocks"][number]>();
  let booked = 0;
  for (const u of units) {
    const b = blocks.get(u.block) ?? { name: u.block, booked: 0, unbooked: 0 };
    if (u.booked) {
      b.booked++;
      booked++;
    } else b.unbooked++;
    blocks.set(u.block, b);
  }
  return { total: units.length, booked, unbooked: units.length - booked, asOf: null, blocks: [...blocks.values()] };
}

/** Some projects have hundreds of blocks: past this many, the rest wait behind a button. */
const BLOCKS_SHOWN = 8;

function UnitsCard({ inv, quarterly, detail, onOpen }: {
  quarterly: ProjectBasic["inventory"];
  inv: Inventory | undefined;
  detail: ProjectDetail | null | undefined;
  onOpen: () => void;
}) {
  const unit = useAreaUnit();
  const preview = detail?.units.filter((u) => !u.booked).slice(0, 3) ?? [];
  const [allBlocks, setAllBlocks] = useState(false);
  // A filing with no units would read "0% booked · 0 of 0 units".
  if (!inv || inv.total === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Units</CardTitle>
          <CardDescription>
            No unit data on GujRERA for this project. The promoter may not have
            filed a quarterly update.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const differs = quarterly && inv !== quarterly && (inv.total !== quarterly.total || inv.booked !== quarterly.booked);
  const sold = soldPercent(inv) ?? 0;
  const age = inv.asOf ? monthsSince(inv.asOf) : null;
  const stale = age != null && age >= STALE_AFTER_MONTHS;
  // Numeric order, so Block 2 comes before Block 10.
  const blocks = [...inv.blocks].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true }),
  );
  const shownBlocks = allBlocks ? blocks : blocks.slice(0, BLOCKS_SHOWN);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Units</CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-1.5">
          {inv !== quarterly && detail
            ? `Individual records retrieved ${fmtDate(detail.fetchedAt)}`
            : inv.asOf
            ? `Quarterly filing: ${formatAsOf(inv.asOf)}`
            : "Update date not available"}
          {stale && (
            <Badge variant="destructive">{Math.floor(age! / 12)}+ yr old</Badge>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <MetricBar metric="bookings" label="Booked" value={sold}
          caption={`${sold}% · ${inv.booked.toLocaleString("en-IN")} of ${inv.total.toLocaleString("en-IN")} units`}
          detail={`${inv.booked.toLocaleString("en-IN")} booked · ${inv.unbooked.toLocaleString("en-IN")} unbooked`} />
        <dl className="grid grid-cols-3 gap-4">
          <Row label="Total">{inv.total}</Row>
          <Row label="Booked"><span className="inline-block size-2 bg-(--chart-bookings)" /> {inv.booked}</Row>
          <Row label="Unbooked"><span className="inline-block size-2 bg-success" /> {inv.unbooked}</Row>
        </dl>
        {differs && (
          <Alert className="border-warning/40 bg-warning/5">
            <AlertDescription>
              The quarterly filing{quarterly.asOf ? ` dated ${formatAsOf(quarterly.asOf)}` : ""} reports {quarterly.booked} of {quarterly.total} booked.
              The individual records above differ. Confirm availability with the developer.
            </AlertDescription>
          </Alert>
        )}
        {preview.length > 0 && (
          <div className="flex flex-col gap-2">
            <h3 className="text-xs text-muted-foreground">Unbooked units · carpet area</h3>
            {preview.map((u) => (
              <div key={JSON.stringify([u.block, u.flat])} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 break-words">{[u.block, u.flat].filter(Boolean).join(" · ")}</span>
                <span className="shrink-0 tabular-nums">{formatArea(u.carpet, unit)}</span>
              </div>
            ))}
          </div>
        )}
        <Button variant="outline" onClick={onOpen}>View individual units</Button>
        {inv.blocks.length > 1 && (
          <>
            <Separator />
            <ul className="flex flex-col gap-1.5 text-sm">
              {shownBlocks.map((b) => (
                <li
                  key={b.name}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="text-muted-foreground">{/^block\b/i.test(b.name) ? b.name : `Block ${b.name}`}</span>
                  <span className="tabular-nums">
                    {b.booked} booked · {b.unbooked} unbooked
                  </span>
                </li>
              ))}
            </ul>
            {blocks.length > BLOCKS_SHOWN && (
              <Button
                variant="outline"
                size="sm"
                className="self-start max-md:h-10"
                aria-expanded={allBlocks}
                onClick={() => setAllBlocks(!allBlocks)}
              >
                {allBlocks
                  ? "Show fewer blocks"
                  : `Show all ${blocks.length} blocks`}
              </Button>
            )}
          </>
        )}
        {!differs && <p className="text-xs text-muted-foreground">Confirm current availability with the developer.</p>}
      </CardContent>
    </Card>
  );
}

/** One large photo with a thumbnail strip. The large photo opens a full-screen viewer. */
function Gallery({
  name,
  uids,
  brochureSrc,
  onBroken,
}: {
  name: string;
  /** Image URLs. */
  uids: string[];
  /** Those that came from the brochure, for the caption. */
  brochureSrc: Set<string>;
  onBroken: (uid: string) => void;
}) {
  const [active, setActive] = useState<string | null>(null);
  const main = active && uids.includes(active) ? active : uids[0]!;
  const index = uids.indexOf(main);
  const [api, setApi] = useState<CarouselApi>();
  const [startIndex, setStartIndex] = useState(0);
  useEffect(() => {
    if (!api) return;
    const sync = () => setActive(uids[api.selectedScrollSnap()] ?? null);
    api.on("select", sync).on("reInit", sync);
    return () => { api.off("select", sync).off("reInit", sync); };
  }, [api, uids]);
  return (
    <div className="flex min-w-0 flex-col gap-2 lg:col-span-3">
      <Dialog>
        {/* Not a link: GujRERA serves photos as downloads, so clicking would save a file. */}
        <DialogTrigger
          onClick={() => setStartIndex(index)}
          aria-label={`View photo ${index + 1} of ${uids.length} full screen`}
          className={cn(
            "group relative block w-full cursor-zoom-in overflow-hidden border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring",
            MEDIA_HEIGHT,
          )}
        >
          <Photo
            key={main}
            src={main}
            alt={name}
            className="size-full object-cover"
            onError={() => onBroken(main)}
          />
          <span className="absolute right-2 bottom-2 flex items-center gap-1 bg-background/80 px-2 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 max-md:opacity-100">
            <ExpandIcon className="size-3.5" aria-hidden />
            {uids.length > 1 ? `${index + 1} / ${uids.length}` : "View"}
          </span>
        </DialogTrigger>
        <DialogContent
          className="max-w-[calc(100%-1rem)] gap-2 p-2 sm:max-w-5xl"
          onKeyDown={(e) => {
            if (e.defaultPrevented) return;
            if (e.key === "ArrowRight") api?.scrollNext();
            if (e.key === "ArrowLeft") api?.scrollPrev();
          }}
        >
          <DialogHeader className="px-2 pt-1">
            <DialogTitle className="truncate">{name}</DialogTitle>
            <DialogDescription>
              Photo {index + 1} of {uids.length} · {brochureSrc.has(main) ? "from the brochure" : "from GujRERA"}
            </DialogDescription>
          </DialogHeader>
          <Carousel aria-label="Project photos" opts={{ loop: true, startIndex }} setApi={setApi}
            className="min-w-0 bg-muted">
            <CarouselContent className="ml-0">
              {uids.map((src, i) => (
                <CarouselItem key={src} className="h-[70svh] pl-0" aria-label={`${i + 1} of ${uids.length}`}>
                  <Photo src={src} alt={`${name}, photo ${i + 1}`} loading="lazy"
                    className="size-full object-contain select-none" draggable={false} onError={() => onBroken(src)} />
                </CarouselItem>
              ))}
            </CarouselContent>
            {uids.length > 1 && <>
              <CarouselPrevious aria-label="Previous photo" className="left-2 max-md:size-10" />
              <CarouselNext aria-label="Next photo" className="right-2 max-md:size-10" />
            </>}
          </Carousel>
        </DialogContent>
      </Dialog>
      {uids.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {uids.map((u, i) => (
            <button
              key={u}
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={u === main}
              onClick={() => setActive(u)}
              className={cn(
                "h-16 w-24 shrink-0 overflow-hidden border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring",
                u === main && "ring-2 ring-primary",
              )}
            >
              <Photo
                src={u}
                alt=""
                loading="lazy"
                className="size-full object-cover"
                onError={() => onBroken(u)}
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Photos and map side by side. Either one takes the full width when the other has nothing to show. */
function Hero({
  basic,
  detail,
  photosPending,
  loc,
}: {
  basic: ProjectBasic;
  /** Site photos, signed-in users only. */
  detail: ProjectDetail | null | undefined;
  /** The full photo list may still arrive, so keep room for it when there is no cover to show yet. */
  photosPending: boolean;
  loc: (Property & { lat: number; lng: number }) | null;
}) {
  const [broken, setBroken] = useState<Set<string>>(new Set());
  const site = detail?.photos?.length
    ? detail.photos
    : basic.coverUid
      ? [basic.coverUid]
      : [];
  // The brochure's images lead: GujRERA's photos are construction-site shots.
  const ours = basic.images.map((img) => img.full);
  const all = [...ours, ...site.map(photoUrl)];
  const uids = all.filter((u) => !broken.has(u));
  const showPhotos = uids.length > 0 || photosPending;
  const address = `${basic.project.address ?? "Address not listed"}${basic.pinCode ? ` – ${basic.pinCode}` : ""}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:col-span-2 lg:grid-cols-5">
      {uids.length > 0 ? (
        <Gallery
          name={basic.project.name}
          uids={uids}
          brochureSrc={new Set(ours)}
          onBroken={(u) => setBroken((b) => new Set(b).add(u))}
        />
      ) : (
        photosPending && (
          <Skeleton className={cn("lg:col-span-3", MEDIA_HEIGHT)} />
        )
      )}
      <div
        className={cn(
          "flex min-w-0 flex-col gap-2",
          showPhotos ? "lg:col-span-2" : "lg:col-span-5",
        )}
      >
        {loc ? (
          <div className={cn("isolate overflow-hidden border", MEDIA_HEIGHT)}>
            <LocationMap p={loc} polygon={basic.polygon} />
          </div>
        ) : (
          <Empty className={cn("border", MEDIA_HEIGHT)}>
            <EmptyHeader>
              <EmptyTitle>No map location</EmptyTitle>
              <EmptyDescription>
                GujRERA has no location data for this project.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        <div className="flex items-start justify-between gap-3 max-md:flex-col max-md:items-stretch">
          <p className="flex min-w-0 gap-1.5 text-sm">
            <MapPinIcon
              className="mt-0.5 size-3.5 shrink-0 text-muted-foreground"
              aria-hidden
            />
            {address}
          </p>
          {loc && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0 max-md:h-10"
              nativeButton={false}
              render={
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${loc.lat},${loc.lng}`}
                  target="_blank"
                  rel="noreferrer"
                />
              }
            >
              <NavigationIcon data-icon="inline-start" />
              Directions
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function Fact({
  icon: Icon,
  tone,
  label,
  value,
  hint,
  badge,
  primary,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  value: string;
  hint?: string;
  badge?: React.ReactNode;
  primary?: boolean;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon aria-hidden className={cn("size-4", tone)} />
        {label}
      </dt>
      <dd
        className={cn(
          "text-sm font-semibold tabular-nums",
          primary && "text-primary",
        )}
      >
        {value}
      </dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
      {badge && <dd>{badge}</dd>}
    </div>
  );
}

/** The six numbers a buyer checks first. */
function KeyFacts({ basic, snapshot }: { basic: ProjectBasic; snapshot?: Inventory }) {
  const unit = useAreaUnit();
  const { project: p, possession, progress, inventory: inv } = basic;
  const { short } = AREA_UNIT_INFO[unit];

  const [cost1, cost2] = p.costRange;
  const perArea = pricePerArea(p, unit);
  const size = formatUnitSize(p.areaRange, unit);

  const built = progress?.overall ?? null;
  const elapsed = progress?.timeElapsed ?? null;
  const ahead = built != null && elapsed != null ? built >= elapsed : null;
  const counts = snapshot ?? inv;
  const sold = soldPercent(counts);
  const overdue = !!inv?.asOf && monthsSince(inv.asOf) >= OVERDUE_AFTER_MONTHS;

  return (
    <Card className="lg:col-span-2">
      <CardContent>
        <dl className={FACTS_GRID}>
          <Fact
            icon={IndianRupeeIcon} tone="text-(--chart-fees)" label="Price"
            primary
            value={
              cost1 === cost2
                ? inrCompact(cost1)
                : `${inrCompact(cost1)} – ${inrCompact(cost2)}`
            }
            hint={
              perArea != null
                ? `≈ ₹${perArea.toLocaleString("en-IN")}/${short} (estimate)`
                : undefined
            }
          />
          <Fact icon={RulerIcon} tone="text-(--chart-expenditure)" label="Unit size" value={size} />
          <Fact
            icon={CalendarDaysIcon} tone="text-(--chart-interest)" label="Possession"
            value={possession ? fmtDate(possession.date) : "—"}
            hint={possession ? "RERA deadline" : undefined}
            badge={
              possession?.extended ? (
                <Badge variant="destructive">Extended</Badge>
              ) : undefined
            }
          />
          <Fact
            icon={HardHatIcon} tone="text-(--chart-construction)" label="Construction"
            value={built != null ? `${Math.round(built * 10) / 10}%` : "—"}
            hint={built == null ? "Not available yet" : undefined}
            badge={
              ahead == null ? undefined : (
                <Badge variant={ahead ? "success" : "destructive"}>
                  {ahead ? "On schedule" : "Behind schedule"}
                </Badge>
              )
            }
          />
          <Fact
            icon={Building2Icon} tone="text-(--chart-bookings)" label="Booked"
            value={sold != null ? `${sold}%` : "—"}
            hint={
              counts && sold != null
                ? `${counts.booked} of ${counts.total} ${snapshot ? "unit records" : "units"}`
                : undefined
            }
          />
          <Fact
            icon={ClipboardCheckIcon} tone="text-(--chart-principal)" label="RERA update"
            value={inv?.asOf ? formatAsOf(inv.asOf) : "—"}
            badge={
              overdue ? (
                <Badge variant="destructive">Over 2 years old</Badge>
              ) : undefined
            }
          />
        </dl>
      </CardContent>
    </Card>
  );
}

/** Only what a buyer should not miss. Nothing renders when all is well. */
function RegistrationCard({ basic }: { basic: ProjectBasic }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Registration</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-col gap-4">
          <Row label="Registration period">{basic.period ?? "—"}</Row>
          {basic.description && (
            <Row label="Description">{basic.description}</Row>
          )}
        </dl>
      </CardContent>
    </Card>
  );
}

function RegNumber({ regNo }: { regNo: string }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(regNo);
      toast.success("RERA number copied");
    } catch {
      toast.error("Could not copy the RERA number");
    }
  };
  return (
    <div className="flex items-center gap-1">
      <span className="min-w-0 break-all font-mono text-xs">{regNo}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        className="max-md:size-10"
        aria-label="Copy RERA number"
        onClick={copy}
      >
        <CopyIcon />
      </Button>
    </div>
  );
}

const TABS = ["overview", "units", "cost", "insights", "documents"] as const;

function projectTab(section: string | null) {
  if (section && ["progress", "promoters", "track", "compliance"].includes(section)) return "insights";
  if (section && ["brochure", "papers", "layout", "registration"].includes(section)) return "documents";
  return TABS.find((tab) => tab === section) ?? "overview";
}

const FEATURED_DOCS = [
  ["Brochure", "brochure", "Brochure"],
  ["Approved layout plan", "layout", "Layout plan"],
  ["Registration certificate", "registration", "RERA certificate"],
] as const;

function Loaded({ basic, initialTab }: { basic: ProjectBasic; initialTab: string | null }) {
  const back = useBack("/projects");
  const p = basic.project;
  useEffect(() => rememberProject(p.id), [p.id]);
  const color = colorFor(p.projectType);
  const { auth, detail: savedDetail, refreshing, refreshFailed, retry } = useDetail(p);
  const detail = useMemo(() => savedDetail ? {
    ...savedDetail, units: savedDetail.units.map(withUnitCategory),
  } : savedDetail, [savedDetail]);
  // Big projects mean hundreds of GujRERA requests, so say why it is taking a while.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!refreshing) return setSlow(false);
    const timer = setTimeout(() => setSlow(true), 10_000);
    return () => clearTimeout(timer);
  }, [refreshing]);
  const preferredUnit = useAreaUnit();
  const locked = auth === "signed-out";
  const snapshot = useMemo(() => detail ? unitSnapshot(detail.units) : undefined, [detail]);
  const [section, setSection] = useState(initialTab);
  const tab = projectTab(section);
  const [unitCategory, setUnitCategory] = useState<UnitCategory>();
  const [unitArea, setUnitArea] = useState<number | null>(null);
  const featured = detail ? FEATURED_DOCS.filter(([label]) => detail.docs.some((doc) => doc.label === label && doc.uid)) : [];
  const setTab = (next: string) => {
    if (next !== "units") setUnitCategory(undefined);
    setSection(next);
    replaceParams({ tab: next === "overview" ? null : next });
  };
  const openSection = (next: string) => {
    setTab(next);
    requestAnimationFrame(() => {
      tabList.current?.querySelector<HTMLElement>("[data-active]")?.focus({ preventScroll: true });
      tabList.current?.scrollIntoView({ block: "start" });
    });
  };
  // On a phone the tab list scrolls sideways: keep the open tab in view, and fade an edge that has more tabs past it.
  const tabList = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: false, end: false });
  const measureTabs = () => {
    const l = tabList.current;
    if (!l) return;
    const start = l.scrollLeft > 1;
    const end = l.scrollLeft + l.clientWidth < l.scrollWidth - 1;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  };
  useEffect(() => {
    // Scroll the list only, never the page: scrollIntoView would also move the page to a list below the fold.
    const list = tabList.current;
    const active = list?.querySelector<HTMLElement>("[data-active]");
    if (list && active) {
      const l = list.getBoundingClientRect();
      const a = active.getBoundingClientRect();
      if (a.left < l.left) list.scrollTo({ left: list.scrollLeft + a.left - l.left });
      else if (a.right > l.right) list.scrollTo({ left: list.scrollLeft + a.right - l.right });
    }
    measureTabs();
  }, [tab]);
  useEffect(() => {
    window.addEventListener("resize", measureTabs);
    return () => window.removeEventListener("resize", measureTabs);
  }, []);
  const tabFade = `linear-gradient(to right, ${edges.start ? "transparent, black 1.5rem" : "black"}, ${edges.end ? "black calc(100% - 1.5rem), transparent" : "black"})`;
  const loc = hasLocation(p) && !basic.badCoordinates ? p : null;
  return (
    <div className="flex w-full flex-col gap-4 p-4">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="self-start max-md:h-10"
          // Opened directly (a shared link) there is nothing in the app to go back to.
          onClick={back}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Back
        </Button>
        <DetailBreadcrumb section="Projects" name={p.name} />
      </div>

      <header className="flex flex-wrap items-start justify-between gap-3 max-md:flex-col max-md:items-stretch">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-2xl font-semibold break-words max-md:text-xl">{p.name}</h1>
          <p className="text-sm text-muted-foreground">
            {basic.promoterId ? (
              <Link
                href={`/developers/${basic.promoterId}`}
                className="underline-offset-4 hover:text-foreground hover:underline max-md:inline-block max-md:py-2"
              >
                {p.promoter ?? "Developer profile"}
              </Link>
            ) : (
              (p.promoter ?? "Promoter not listed")
            )}
          </p>
          <RegNumber regNo={basic.regNo} />
          <div className="flex flex-wrap gap-1.5">
            <Badge variant="outline">
              <TypeDot color={color} />
              {p.projectType ?? "Unknown type"}
            </Badge>
            <PropertyTypeBadges project={p} />
            {basic.promoterType && (
              <Badge variant="secondary">{basic.promoterType}</Badge>
            )}
            <Badge variant="secondary">GujRERA</Badge>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <CompareButton projectId={p.id} className="max-md:h-10 max-md:flex-1" />
          <SaveButton projectId={p.id} labelled className="max-md:h-10 max-md:flex-1" />
        </div>
      </header>

      {(refreshing || refreshFailed) && (
        <p
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 text-xs text-muted-foreground"
        >
          {refreshing ? (
            <>
              <Spinner className="size-3" />
              {slow
                ? "Fetching latest from GujRERA… Large projects can take a minute or two."
                : "Fetching latest from GujRERA…"}
            </>
          ) : (
            <>
              {detail
                ? `Could not refresh. Showing the copy saved on ${fmtDate(detail.fetchedAt)}.`
                : "Could not load this project’s details."}
              <Button variant="outline" size="xs" className="max-md:h-10" onClick={retry}>
                Retry
              </Button>
            </>
          )}
        </p>
      )}

      <Tabs value={tab} onValueChange={setTab} className="gap-0">
        {/* The tabs do not fit a phone: the list scrolls sideways instead of squeezing the labels. */}
        <TabsList
          ref={tabList}
          onScroll={measureTabs}
          style={{ maskImage: tabFade }}
          aria-label="Project details"
          className="w-full scroll-mt-16 justify-start overflow-x-auto [scrollbar-width:none] sm:w-fit sm:max-w-full max-md:group-data-horizontal/tabs:h-12"
        >
          {TABS.map((name) => (
            <TabsTrigger key={name} value={name} className="max-sm:px-1.5">
              {name[0]!.toUpperCase() + name.slice(1)}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="overview" className={PANEL}>
          <KeyFacts basic={basic} snapshot={snapshot} />
          <Hero
            basic={basic}
            detail={detail}
            photosPending={auth !== "signed-out" && detail === undefined}
            loc={loc}
          />
          <HealthCard basic={basic} detail={detail} compact locked={locked} onViewAll={() => openSection("insights")} />
          <UnitsCard inv={snapshot ?? basic.inventory ?? undefined} quarterly={basic.inventory} detail={detail} onOpen={() => openSection("units")} />
          {!locked && detail && (
            <InventoryBreakdown detail={detail} onSelect={(category) => {
              setUnitCategory(category);
              openSection("units");
            }} />
          )}
          <DetailColumns>
            {locked ? <LoginPrompt /> : <SummaryExtras d={detail} />}
            <CostPreview basic={basic} onOpen={() => openSection("cost")} />
            {basic.promoterId && (
              <TrackRecordCard promoterId={basic.promoterId} onOpenTab={() => openSection("track")} />
            )}
            {!locked && <ContactCard d={detail} />}
          </DetailColumns>
          {loc && <NearbyCard id={p.id} point={loc} />}
          {featured.length > 0 && (
            <section className="flex flex-wrap items-center gap-2 border-t pt-4 lg:col-span-2">
              <h2 className="mr-2 text-sm font-medium">Key documents</h2>
              {featured.map(([label, target, name]) => (
                <Button key={label} variant="outline" onClick={() => openSection(target)}>
                  <FileTextIcon data-icon="inline-start" />{name}
                </Button>
              ))}
            </section>
          )}
          <p className="text-xs text-muted-foreground lg:col-span-2">Source: Gujarat RERA public portal</p>
        </TabsContent>
        <TabsContent value="units" className="pt-4">
          {locked ? <LoginPrompt /> : (
            <UnitsTab d={detail} initialCategory={unitCategory} onCalculate={(area) => {
              setUnitArea(area);
              openSection("cost");
            }} />
          )}
        </TabsContent>
        <TabsContent value="cost" className="pt-4">
          <CostCard basic={basic} defaultUnit={preferredUnit} initialAreaM2={locked ? null : unitArea} />
        </TabsContent>
        <TabsContent value="insights" className="pt-4">
          <InsightsTab key={section} basic={basic} detail={detail} auth={auth} initialSection={section} />
        </TabsContent>
        <TabsContent value="documents" className={PANEL}>
          {locked ? <LoginPrompt /> : <DocumentsTab key={section} d={detail} initialSection={section} />}
          <RegistrationCard basic={basic} />
        </TabsContent>
      </Tabs>
      {/* Keep the calculator’s right-aligned amounts clear of floating controls. */}
      <ScrollToTop inline={tab === "cost"} />
    </div>
  );
}

/** The same shape as the Summary tab, so nothing jumps when the project arrives. */
function PageSkeleton() {
  return (
    <div
      className="flex w-full flex-col gap-4 p-4"
      aria-busy="true"
    >
      <span role="status" className="sr-only">
        Loading project…
      </span>
      <Skeleton className="h-7 w-20" />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Skeleton className="h-8 w-2/3 max-w-md" />
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-6 w-72 max-w-full" />
          <div className="flex gap-1.5">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
        <Skeleton className="h-7 w-20" />
      </div>
      <div>
        <Skeleton className="h-8 w-full sm:w-96" />
        <div className={PANEL}>
          <div className="grid grid-cols-1 gap-4 lg:col-span-2 lg:grid-cols-5">
            <Skeleton className={cn("lg:col-span-3", MEDIA_HEIGHT)} />
            <div className="flex flex-col gap-2 lg:col-span-2">
              <Skeleton className={MEDIA_HEIGHT} />
              <Skeleton className="h-7 w-full" />
            </div>
          </div>
          <Card className="lg:col-span-2">
            <CardContent className={FACTS_GRID}>
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="flex flex-col gap-1">
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-5 w-24 max-w-full" />
                  <Skeleton className="h-3.5 w-20" />
                </div>
              ))}
            </CardContent>
          </Card>
          <CardSkeleton rows={3} />
          <CardSkeleton rows={3} />
        </div>
      </div>
    </div>
  );
}

export default function ProjectDetails({ id, tab = null }: { id: number; tab?: string | null }) {
  const q = useQuery({
    ...trpc.rera.basic.queryOptions({ id }),
    staleTime: 5 * 60_000,
    retry: (count, error) => error.data?.code !== "NOT_FOUND" && count < 2,
  });
  if (q.isPending) return <PageSkeleton />;
  if (!q.data) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Project not available</EmptyTitle>
          <EmptyDescription>
            {q.error?.message ?? "This project could not be loaded."}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button nativeButton={false} render={<Link href="/projects" />}>
            Back to search
          </Button>
        </EmptyContent>
      </Empty>
    );
  }
  return <Loaded key={id} basic={q.data} initialTab={tab} />;
}
