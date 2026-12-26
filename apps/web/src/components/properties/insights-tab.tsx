"use client";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@niveshghar/ui/components/accordion";
import { Empty, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import { cn } from "@niveshghar/ui/lib/utils";
import {
  Building2Icon,
  ChartColumnIncreasingIcon,
  ClipboardListIcon,
  HardHatIcon,
  LandmarkIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { filingSummary, type ProjectDetail } from "./detail";
import { DetailColumns } from "./detail-columns";
import {
  AmenityProgress,
  BankCard,
  CardSkeleton,
  Compliance,
  type DetailState,
  LandRecords,
  LoginPrompt,
  ProgressHero,
  PromotersTab,
  Spend,
  Stages,
  TrendChart,
  Unavailable,
} from "./detail-tabs";
import HealthCard from "./health-card";
import { InventoryWarnings } from "./inventory-breakdown";
import { SalesVelocity } from "./sales-velocity";
import { TrackRecordTab } from "./track-record-tab";
import type { ProjectBasic } from "./types";

function Section({ name, title, summary, icon: Icon, tone, children }: {
  name: string;
  title: string;
  summary: string;
  icon: LucideIcon;
  tone: string;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={name} className="min-w-0">
      <AccordionTrigger data-section={name} className="min-w-0 scroll-mt-24 items-center gap-3 py-4">
        <Icon aria-hidden className={cn("size-5 shrink-0", tone)} />
        <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
          <span className="text-sm">{title}</span>
          <span className="min-w-0 break-words font-normal text-muted-foreground sm:text-right">{summary}</span>
        </span>
      </AccordionTrigger>
      <AccordionContent className="grid min-w-0 grid-cols-1 items-start gap-4 px-px pt-px pb-4 lg:grid-cols-2 lg:[&>*:only-child]:col-span-2">
        {children}
      </AccordionContent>
    </AccordionItem>
  );
}

function Construction({ d }: { d: ProjectDetail }) {
  const overall = d.scores?.overall ?? d.blocks[0]?.progress;
  if (overall == null && d.trend.length < 2 && !d.blocks.some((block) => block.stages.length) && !d.amenities.length) {
    return <Empty><EmptyHeader><EmptyTitle>No construction updates on file</EmptyTitle></EmptyHeader></Empty>;
  }
  return (
    <>
      <ProgressHero d={d} />
      <TrendChart points={d.trend} />
      <Stages d={d} />
      <AmenityProgress d={d} />
    </>
  );
}

export function InsightsTab({ basic, detail, auth, initialSection }: {
  basic: ProjectBasic;
  detail: ProjectDetail | null | undefined;
  auth: DetailState["auth"];
  initialSection?: string | null;
}) {
  // Old progress links also exposed the public sales chart to signed-out visitors.
  const [open, setOpen] = useState<string[]>(initialSection === "progress" ? ["progress", "sales"]
    : initialSection && initialSection !== "insights" ? [initialSection] : []);
  const panel = useRef<HTMLDivElement>(null);
  const signedIn = auth === "signed-in";
  const d = signedIn ? detail : undefined;
  const progress = d?.scores?.overall ?? d?.blocks[0]?.progress ?? basic.progress?.overall;
  const inventory = basic.inventory;
  const filings = d && filingSummary(d);
  const hasDisclosures = d && (d.landRecords || d.collectionBank || d.reraAccount || d.finance ||
    Object.values(d.cost).some((value) => value != null));
  const showSection = (name: string) => {
    setOpen((current) => current.includes(name) ? current : [...current, name]);
    const target = panel.current?.querySelector<HTMLElement>(`[data-section="${name}"]`)
      ?? panel.current?.querySelector<HTMLElement>("[data-access]");
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  };
  return (
    <div ref={panel} className="flex min-w-0 flex-col gap-4 lg:col-span-2">
      <HealthCard basic={basic} detail={d} locked={auth === "signed-out"}
        onOpenTab={(tab, key) => showSection(key === "filings" ? "compliance" : tab)} />
      {d && <InventoryWarnings detail={d} quarterly={inventory} />}
      {!d && (
        <div data-access tabIndex={-1} className="scroll-mt-24">
          {auth === "signed-out" ? <LoginPrompt /> : d === null ? <Unavailable /> : <CardSkeleton rows={3} />}
        </div>
      )}
      <Accordion multiple value={open} onValueChange={setOpen}>
        {d && (
          <Section name="progress" title="Construction progress" icon={HardHatIcon} tone="text-(--chart-construction)"
            summary={progress == null ? "Stages and amenities" : `${Math.round(progress)}% complete`}>
            <Construction d={d} />
          </Section>
        )}
        <Section name="sales" title="Sales & demand" icon={ChartColumnIncreasingIcon} tone="text-(--chart-bookings)"
          summary={inventory?.total ? `Quarterly filing · ${inventory.booked.toLocaleString("en-IN")} of ${inventory.total.toLocaleString("en-IN")} booked` : "Booking history"}>
          <SalesVelocity basic={basic} />
        </Section>
        {signedIn && (
          <Section name="track" title="Developer track record" icon={Building2Icon} tone="text-(--chart-expenditure)"
            summary={basic.project.promoter || "Other projects and related firms"}>
            <TrackRecordTab promoterId={basic.promoterId} ready />
          </Section>
        )}
        {d && (
          <Section name="promoters" title="Promoters & professionals" icon={UsersIcon} tone="text-(--chart-fees)"
            summary="Earlier projects, signatory and team">
            <PromotersTab d={d} />
          </Section>
        )}
        {d && filings && (
          <Section name="compliance" title="RERA compliance" icon={ClipboardListIcon}
            tone={filings.overdue ? "text-destructive" : filings.filed ? "text-success" : "text-muted-foreground"}
            summary={d.quarters.length ? `${filings.filed} quarterly filings · ${filings.overdue} overdue` : "No quarterly filings on record"}>
            <Compliance d={d} />
          </Section>
        )}
        {d && hasDisclosures && (
          <Section name="disclosures" title="Land & financial disclosures" icon={LandmarkIcon} tone="text-(--chart-expenditure)"
            summary="Records filed with GujRERA">
            <DetailColumns>
              {d.landRecords && <LandRecords r={d.landRecords} />}
              <Spend d={d} />
              <BankCard d={d} />
            </DetailColumns>
          </Section>
        )}
      </Accordion>
    </div>
  );
}
