import { Badge } from "@niveshghar/ui/components/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@niveshghar/ui/components/card";
import { Progress, ProgressLabel, ProgressValue } from "@niveshghar/ui/components/progress";
import { Separator } from "@niveshghar/ui/components/separator";
import { cn } from "@niveshghar/ui/lib/utils";
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  BookmarkIcon,
  Building2Icon,
  CalendarClockIcon,
  CalendarIcon,
  CheckCircle2Icon,
  CheckIcon,
  FileCheck2Icon,
  FileClockIcon,
  GitCompareIcon,
  HandshakeIcon,
  HardHatIcon,
  MapIcon,
  MapPinIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  ShieldIcon,
  SparklesIcon,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";

import { MAX_COMPARED } from "@/components/properties/constants";

import ArchitecturalBackground from "./architectural-background";
import TopBar from "./top-bar";

/** Counted from the database on this date. */
const COUNTED_ON = "10 Nov 2026";
const COUNTS = [
  { n: "17,723", label: "Gujarat RERA Projects Registered", sub: "Fully indexed & searchable" },
  { n: "8,308", label: "Builders with Historical Record", sub: "Past delays & filings tracked" },
  { n: "11.5 Lakh", label: "Units with Live Booking Status", sub: "Actual sold vs declared inventory" },
];

/** RERA Comparison Rows matching reference image */
const VERIFICATION_ROWS = [
  {
    icon: ShieldIcon,
    iconBg: "bg-[#EAF6EE] text-[#258044]",
    label: "REGISTRATION STATUS",
    statusBadge: {
      text: "GOOD",
      icon: CheckIcon,
      bg: "bg-[#EAF6EE] text-[#258044] border-[#BFE5CE]",
    },
    adClaim: "Registered with RERA",
    reraFiling: "True. The registration is on Gujarat RERA's record.",
  },
  {
    icon: Building2Icon,
    iconBg: "bg-[#FCEAE9] text-[#D94B45]",
    label: "INVENTORY & BOOKINGS",
    statusBadge: {
      text: "PROBLEM",
      icon: AlertCircleIcon,
      bg: "bg-[#FCEAE9] text-[#D94B45] border-[#F8C8C6]",
    },
    adClaim: "90% sold out. Hurry!",
    reraFiling: "212 of 384 units are booked. That is 55%, not 90%.",
  },
  {
    icon: CalendarIcon,
    iconBg: "bg-[#FCEAE9] text-[#D94B45]",
    label: "POSSESSION DATE",
    statusBadge: {
      text: "PROBLEM",
      icon: AlertCircleIcon,
      bg: "bg-[#FCEAE9] text-[#D94B45] border-[#F8C8C6]",
    },
    adClaim: "Possession by Dec 2025",
    reraFiling: "The deadline was extended to 30 Jun 2027.",
  },
  {
    icon: HandshakeIcon,
    iconBg: "bg-[#FEF5E7] text-[#D69A32]",
    label: "BUILDER RECORD",
    statusBadge: {
      text: "LOOK CLOSER",
      icon: AlertTriangleIcon,
      bg: "bg-[#FEF5E7] text-[#D69A32] border-[#FCE1B9]",
    },
    adClaim: "A builder you can trust",
    reraFiling: "Of 5 earlier projects the builder declared, 2 were delayed.",
  },
];

/** Sample Residency health checks */
const SAMPLE_HEALTH = [
  { name: "Quarterly updates", state: "ok", text: "All 11 updates due so far were filed." },
  { name: "Construction pace", state: "bad", text: "Well behind: 38% built with 71% of the time used." },
  { name: "Completion deadline", state: "warn", text: "Extended to 30 Jun 2027." },
  { name: "Builder's earlier projects", state: "warn", text: "2 of 5 declared projects were delayed." },
  { name: "How recent the data is", state: "ok", text: "Updated on RERA 6 weeks ago." },
];

/** 8 Popular Gujarat Cities in exactly 2 rows of 4 */
const POPULAR_CITIES = [
  { name: "Ahmedabad", projects: "5,671", active: true },
  { name: "Vadodara", projects: "2,947" },
  { name: "Surat", projects: "2,673" },
  { name: "Rajkot", projects: "2,024" },
  { name: "Gandhinagar", projects: "1,716" },
  { name: "Bhavnagar", projects: "749" },
  { name: "Valsad", projects: "403" },
  { name: "Jamnagar", projects: "315" },
];

const CHECKS = [
  {
    name: "Quarterly updates",
    icon: FileClockIcon,
    text: "Has the builder filed every quarterly financial and physical update RERA asks for on time?",
  },
  {
    name: "Construction pace",
    icon: HardHatIcon,
    text: "Is the declared percentage of civil work keeping pace with the project timeline elapsed?",
  },
  {
    name: "Completion deadline",
    icon: CalendarClockIcon,
    text: "Was the official completion date extended via form revisions, or is work still pending past the deadline?",
  },
  {
    name: "Builder's earlier track record",
    icon: Building2Icon,
    text: "Were earlier projects completed on time, or do they carry legal orders, consumer complaints, or delays?",
  },
  {
    name: "Data freshness",
    icon: RefreshCwIcon,
    text: "When did the builder last submit an audit report to the Gujarat RERA authority?",
  },
];

const DISCOVERY_WAYS: { href: Route; icon: typeof MapIcon; name: string; text: string; action: string }[] = [
  {
    href: "/map",
    icon: MapIcon,
    name: "Interactive Map View",
    text: "Every verified project in Gujarat plotted on the map. Filter by budget, unit types, and possession year.",
    action: "Explore Map",
  },
  {
    href: "/compare",
    icon: GitCompareIcon,
    name: "Side-by-Side Comparison",
    text: `Compare up to ${MAX_COMPARED} projects head-to-head on booking rates, construction progress, and true deadlines.`,
    action: "Compare Now",
  },
  {
    href: "/developers",
    icon: Building2Icon,
    name: "Builder Records Directory",
    text: "Complete promoter portfolios in one dossier: total projects built, on-time delivery rates, and extensions.",
    action: "Browse Builders",
  },
  {
    href: "/saved",
    icon: BookmarkIcon,
    name: "Saved Due-Diligence Shortlist",
    text: "Bookmark prospective properties and monitor updates as new quarterly filings are registered.",
    action: "View Saved",
  },
];

const SOURCE_CARDS = [
  {
    title: "Filed with Gujarat RERA",
    text: "Every figure is derived directly from the builder's official quarterly filings submitted to the Gujarat Real Estate Regulatory Authority. Filing dates are transparently displayed.",
  },
  {
    title: "Objective Fact Verification",
    text: "We present the builder's declared data alongside commercial marketing claims. We do not accept advertising, paid rankings, or promotional sponsorships.",
  },
  {
    title: "Open Discovery & Free Login",
    text: "Search, map exploration, and basic project profiles are 100% free with no account required. Accessing the full deep-dive RERA history needs only a free login.",
  },
  {
    title: "Buyer Privacy Protected",
    text: "No individual buyer names, phone numbers, or private financial details are ever tracked, stored, or revealed. We solely audit builder and project filings.",
  },
];

const CONTAINER_WRAP = "mx-auto w-full max-w-[1400px] px-6 sm:px-10";

/**
 * Modern Horizontal Search Interface:
 * Height: 60px, rounded-12px, solid white background, border #E8E2D8.
 */
function HeroSearch({ id, map = true, className }: { id: string; map?: boolean; className?: string }) {
  return (
    <form
      action="/search"
      role="search"
      className={cn(
        "group relative flex flex-col sm:flex-row items-stretch sm:items-center rounded-[12px] bg-white border border-[#E8E2D8] p-1.5 shadow-[0_8px_30px_rgba(18,70,56,0.06)] transition-all duration-200 focus-within:border-[#124638] focus-within:shadow-[0_8px_36px_rgba(18,70,56,0.12)] gap-2 h-auto sm:h-[60px]",
        className,
      )}
    >
      <div className="flex flex-1 items-center gap-3 pl-3 pr-2 min-h-[46px] sm:min-h-full">
        <SearchIcon className="size-5 text-[#68736D] shrink-0" aria-hidden="true" />
        <input
          id={id}
          name="q"
          type="search"
          required
          maxLength={100}
          autoComplete="off"
          spellCheck={false}
          placeholder="Project name, area, builder or RERA number"
          className="w-full bg-transparent text-sm md:text-[15px] font-normal text-[#243A32] placeholder:text-[#68736D]/80 focus:outline-none"
        />
      </div>

      <div className="flex items-center gap-2 max-sm:flex-col sm:shrink-0 sm:h-full">
        <button
          type="submit"
          className="inline-flex w-full sm:w-auto h-11 sm:h-full items-center justify-center gap-2 rounded-[10px] bg-[#124638] px-6 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:bg-[#245B4D] active:scale-98 cursor-pointer"
        >
          <span>Check Project</span>
          <ArrowRightIcon className="size-4" />
        </button>

        {map && (
          <Link
            href="/map"
            className="inline-flex w-full sm:w-auto h-11 sm:h-full items-center justify-center gap-2 rounded-[10px] border border-[#E8E2D8] bg-white px-5 text-sm font-medium text-[#243A32] transition-all duration-200 hover:bg-[#F8F1E9] active:scale-98"
          >
            <MapIcon className="size-4 text-[#124638]" />
            <span>Open Map</span>
          </Link>
        )}
      </div>
    </form>
  );
}

/**
 * Right Column: Prominent White RERA Verification Card matching reference image
 */
function ReraVerificationCard() {
  return (
    <div className="relative rounded-[24px] border border-[#E8E2D8] bg-white p-6 sm:p-8 shadow-[0_20px_50px_rgba(18,70,56,0.08)] w-full">
      {/* Card Header */}
      <div className="flex items-center justify-between pb-4">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F4EA] border border-[#CDE5D5] px-3 py-1 text-xs font-bold tracking-wider uppercase text-[#124638]">
          <ShieldCheckIcon className="size-3.5 text-[#124638]" />
          <span>VERIFICATION AUDIT</span>
        </div>
        <span className="text-[11px] font-bold tracking-wider uppercase text-[#68736D]">
          GUJARAT RERA VERIFIED
        </span>
      </div>

      {/* Card Title & Subtitle */}
      <div className="pb-5 border-b border-[#E8E2D8]">
        <h3 className="text-2xl font-bold tracking-tight text-[#243A32]">
          What the ad says, what RERA says
        </h3>
        <p className="mt-1 text-sm text-[#68736D]">
          Sample Residency: a sample project with made-up figures.
        </p>
      </div>

      {/* 4 Comparison Rows */}
      <div className="divide-y divide-[#E8E2D8]">
        {VERIFICATION_ROWS.map((row, idx) => {
          const RowIcon = row.icon;
          const StatusIcon = row.statusBadge.icon;
          return (
            <div key={idx} className="py-4.5 first:pt-4 last:pb-1 flex items-start gap-4">
              {/* Circular Icon Container */}
              <div
                className={cn(
                  "size-10 sm:size-11 rounded-full flex items-center justify-center shrink-0 mt-0.5",
                  row.iconBg,
                )}
              >
                <RowIcon className="size-5" />
              </div>

              {/* Row Body */}
              <div className="flex-1 min-w-0 flex flex-col gap-2">
                {/* Header: Label & Status Badge */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold tracking-wider uppercase text-[#243A32]">
                    {row.label}
                  </span>

                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide",
                      row.statusBadge.bg,
                    )}
                  >
                    <StatusIcon className="size-3.5 stroke-[2.5]" />
                    <span>{row.statusBadge.text}</span>
                  </span>
                </div>

                {/* Ad Claim Container */}
                <div className="rounded-[8px] bg-[#F8F1E9]/80 px-3 py-1.5 border border-[#E8E2D8]/70">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#68736D]">
                    AD CLAIM:
                  </span>
                  <p className="text-sm font-medium italic text-[#3F4944]">
                    &ldquo;{row.adClaim}&rdquo;
                  </p>
                </div>

                {/* Gujarat RERA Filing */}
                <div className="px-1">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-[#C99532]">
                    GUJARAT RERA FILING:
                  </span>
                  <p className="text-sm font-semibold text-[#243A32] leading-snug">
                    {row.reraFiling}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** Editorial Feature Band for Below-the-Hero Sections */
function EditorialBand({
  title,
  text,
  eyebrow,
  children,
  extra,
  className,
}: {
  title: string;
  text: string;
  eyebrow?: string;
  children: React.ReactNode;
  extra?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border-t border-[#E8E2D8]", className)}>
      <div className={cn(CONTAINER_WRAP, "grid items-start gap-10 py-20 md:py-28 lg:grid-cols-[5fr_7fr] lg:gap-16")}>
        <div className="flex flex-col gap-4 lg:sticky lg:top-28">
          {eyebrow && (
            <span className="text-xs font-bold uppercase tracking-wider text-[#C99532]">
              {eyebrow}
            </span>
          )}
          <h2 className="text-3xl font-bold tracking-tight text-[#243A32] text-balance md:text-4xl">
            {title}
          </h2>
          <p className="max-w-md text-base text-[#68736D] leading-relaxed md:text-lg">
            {text}
          </p>
          {extra}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}

/** Complete Landing Page Transformation matching the reference image */
export default function Landing() {
  return (
    <div className="min-h-screen bg-[#F8F1E9] text-[#243A32] font-sans selection:bg-[#C99532]/25 selection:text-[#124638] overflow-x-hidden">
      {/* 1. Header Navigation Bar (Floating Pill Shape) */}
      <TopBar />

      {/* 2. Main Hero Section */}
      <div className="relative isolate overflow-hidden min-h-[760px] xl:min-h-[840px] flex items-center">
        {/* Background Atmosphere: Skyline + Curved Green Wave with Gold Trim + Foliage + Building */}
        <ArchitecturalBackground />

        <div className={cn(CONTAINER_WRAP, "relative z-10 pt-8 sm:pt-12 pb-20 md:pb-28")}>
          <div className="flex flex-col lg:flex-row items-start gap-12 xl:gap-16">
            {/* LEFT COLUMN: 54% width on desktop */}
            <div className="w-full lg:w-[54%] flex flex-col gap-8 md:gap-9">
              {/* 1. Eyebrow Badge */}
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#CDE5D5] bg-[#E6F4EA] px-3.5 py-1.5 text-xs font-bold tracking-wider uppercase text-[#124638] shadow-sm">
                  <SparklesIcon className="size-3.5 text-[#124638]" />
                  SMART PROPERTY RESEARCH
                </span>
              </div>

              {/* 2. Main Headline with Thick Handcrafted Champagne Gold Swoop */}
              <div className="flex flex-col max-w-[680px]">
                <h1 className="text-4xl sm:text-5xl lg:text-[60px] xl:text-[64px] font-[750] tracking-tight text-[#124638] leading-[1.05] text-balance">
                  Check the project{" "}
                  <span className="inline-block">before you pay the</span>{" "}
                  <span className="relative inline-block">
                    booking amount.
                    {/* Handcrafted Champagne Gold Tapered Brush Stroke Underline */}
                    <svg
                      className="absolute -bottom-2.5 left-0 w-full h-3.5 text-[#C99532]"
                      viewBox="0 0 200 16"
                      fill="none"
                      preserveAspectRatio="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M2 13 C 55 4, 145 4, 198 13 C 150 7, 65 7, 2 13 Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                </h1>

                {/* 3. Description */}
                <p className="mt-5 text-lg md:text-[19px] text-[#3F4944] leading-[1.6] max-w-xl">
                  Verify units booked, construction progress, RERA deadlines and the builder&apos;s record for any project in Gujarat. Search is free and the full RERA record needs a free login.
                </p>
              </div>

              {/* 4. Horizontal Search Bar */}
              <HeroSearch id="hero-search-top" />

              {/* 5. Popular Gujarat Cities (2 rows of 4 on desktop) */}
              <div className="flex flex-col gap-3 pt-1">
                <div className="flex items-center gap-1.5 text-xs font-bold tracking-wider uppercase text-[#68736D]">
                  <MapPinIcon className="size-3.5 text-[#C99532]" />
                  <span>POPULAR GUJARAT CITIES</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {POPULAR_CITIES.map((c) => (
                    <Link
                      key={c.name}
                      href={`/search?q=${encodeURIComponent(c.name)}`}
                      className={cn(
                        "group inline-flex items-center justify-between gap-1.5 rounded-[10px] border px-3 py-2 text-xs sm:text-[13px] font-medium shadow-[0_1px_3px_rgba(0,0,0,0.02)] transition-all duration-200",
                        c.active
                          ? "bg-[#E6F4EA] border-[#BFE0CA] text-[#124638] font-semibold"
                          : "bg-white border-[#E8E2D8] text-[#243A32] hover:border-[#124638]/40 hover:bg-[#F8F1E9]",
                      )}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <MapPinIcon
                          className={cn(
                            "size-3.5 shrink-0",
                            c.active ? "text-[#124638]" : "text-[#68736D]",
                          )}
                        />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="text-[11px] font-normal text-[#68736D] tabular-nums shrink-0">
                        ({c.projects})
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: 46% width on desktop */}
            <div className="w-full lg:w-[46%] lg:sticky lg:top-24">
              <ReraVerificationCard />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Key Statistics Counter Band */}
      <section aria-label="Database stats" className="border-y border-[#E8E2D8] bg-white">
        <dl className={cn(CONTAINER_WRAP, "grid grid-cols-1 divide-y divide-[#E8E2D8] py-8 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:py-12")}>
          {COUNTS.map((c, i) => (
            <div key={c.label} className={cn("flex flex-col gap-1 py-4 sm:py-0", i > 0 && "sm:pl-8")}>
              <dd className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#124638] tabular-nums">
                {c.n}
              </dd>
              <dt className="text-sm font-semibold text-[#243A32]">
                {c.label}
              </dt>
              <p className="text-xs text-[#68736D]">
                {c.sub}
              </p>
            </div>
          ))}
        </dl>
      </section>

      {/* 4. Deep Dive: "Then read the whole record" */}
      <EditorialBand
        eyebrow="Due Diligence Report"
        title="Then read the whole record"
        text="The same project, the way its official dossier shows it: verified bookings, physical building work vs elapsed time, and five automated health checks."
      >
        <Card className="rounded-[22px] border-[#E8E2D8] bg-white shadow-[0_8px_30px_rgba(18,70,56,0.06)]">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-bold text-[#243A32]">
                Sample Residency
              </CardTitle>
              <span className="rounded-full bg-[#124638]/10 px-2.5 py-0.5 text-xs font-semibold text-[#124638]">
                Sample Audit
              </span>
            </div>
            <CardDescription className="flex items-center gap-1.5 text-xs sm:text-sm text-[#68736D]">
              <MapPinIcon className="size-3.5 text-[#C99532]" />
              <span>Bopal, Ahmedabad &middot; Revised Deadline: 30 Jun 2027</span>
            </CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-6">
            <div className="flex flex-col gap-4 rounded-xl bg-[#F8F1E9]/60 p-4 border border-[#E8E2D8]/60">
              <Progress value={55} className="h-2.5 bg-[#E8E2D8]">
                <ProgressLabel className="text-xs font-medium text-[#243A32]">
                  Booked: 212 of 384 units (55%)
                </ProgressLabel>
                <ProgressValue className="text-xs font-bold text-[#124638]" />
              </Progress>

              <Progress value={38} className="h-2.5 bg-[#E8E2D8]">
                <ProgressLabel className="text-xs font-medium text-[#243A32]">
                  Physical Construction Completed (38%)
                </ProgressLabel>
                <ProgressValue className="text-xs font-bold text-[#124638]" />
              </Progress>

              <Progress value={71} className="h-2.5 bg-[#E8E2D8]">
                <ProgressLabel className="text-xs font-medium text-[#243A32]">
                  Project Timeline Expired (71%)
                </ProgressLabel>
                <ProgressValue className="text-xs font-bold text-[#D94B45]" />
              </Progress>
            </div>

            <Separator className="bg-[#E8E2D8]" />

            <div className="flex flex-col gap-3">
              <p className="text-sm font-bold text-[#243A32]">
                5 Core Risk & Compliance Checks
              </p>
              <ul className="flex flex-col divide-y divide-[#E8E2D8]">
                {SAMPLE_HEALTH.map((h) => (
                  <li key={h.name} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
                    <CheckCircle2Icon className="mt-0.5 size-4 text-[#124638] shrink-0" />
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-[#243A32]">{h.name}</span>
                        <span className="text-xs font-bold uppercase text-[#68736D]">{h.state}</span>
                      </div>
                      <p className="text-xs text-[#68736D]">{h.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </CardContent>
        </Card>
      </EditorialBand>

      {/* 5. "Five checks on every project" */}
      <EditorialBand
        eyebrow="Algorithmic Health Audit"
        title="Five checks on every project"
        text="Each project dossier runs five checks on the promoter's sworn filings. Unreported or late milestones show as 'Look closer', never as good."
      >
        <div className="rounded-[22px] border border-[#E8E2D8] bg-white p-4 sm:p-6 shadow-[0_4px_24px_rgba(18,70,56,0.04)]">
          <ul className="flex flex-col divide-y divide-[#E8E2D8]">
            {CHECKS.map(({ name, icon: Icon, text }) => (
              <li key={name} className="flex items-start gap-4 py-5 first:pt-2 last:pb-2">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#124638]/10 text-[#124638]">
                  <Icon className="size-5 stroke-[2]" aria-hidden="true" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="text-base font-bold text-[#243A32]">{name}</p>
                  <p className="text-sm text-[#68736D] leading-relaxed">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </EditorialBand>

      {/* 6. "Where the figures come from" */}
      <EditorialBand
        eyebrow="Transparency & Neutrality"
        title="Where the figures come from"
        text="Real estate decisions involve major lifetime savings. Know what you are reading before you rely on marketing flyers or broker promises."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          {SOURCE_CARDS.map((card) => (
            <div
              key={card.title}
              className="flex flex-col gap-2 rounded-[16px] border border-[#E8E2D8] bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <FileCheck2Icon className="size-4 text-[#C99532]" />
                <h4 className="font-bold text-sm text-[#243A32]">
                  {card.title}
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-[#68736D] leading-relaxed">
                {card.text}
              </p>
            </div>
          ))}
        </div>
      </EditorialBand>

      {/* 7. "More ways to look" */}
      <EditorialBand
        eyebrow="Explore Gujarat Real Estate"
        title="More ways to look"
        text="Start your investigation from a geographic area, a builder's corporate history, or a side-by-side comparison table."
      >
        <ul className="grid gap-4 sm:grid-cols-2">
          {DISCOVERY_WAYS.map(({ href, icon: Icon, name, text, action }) => (
            <li key={href}>
              <Link
                href={href}
                className="group flex h-full flex-col justify-between gap-4 rounded-[16px] border border-[#E8E2D8] bg-white p-6 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-[#124638]/40 hover:shadow-md"
              >
                <div className="flex flex-col gap-2.5">
                  <div className="flex size-10 items-center justify-center rounded-xl bg-[#F8F1E9] text-[#124638]">
                    <Icon className="size-5" />
                  </div>
                  <h4 className="text-base font-bold text-[#243A32]">{name}</h4>
                  <p className="text-xs sm:text-sm text-[#68736D] leading-relaxed">
                    {text}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#124638] group-hover:underline">
                  <span>{action}</span>
                  <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </EditorialBand>

      {/* 8. Bottom Conversion Section */}
      <section className="relative overflow-hidden border-t border-[#E8E2D8] bg-[#124638] py-20 text-white md:py-28">
        <div className="pointer-events-none absolute inset-0 opacity-10">
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="cta-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#C99532" strokeWidth="0.8" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#cta-grid)" />
          </svg>
        </div>

        <div className={cn(CONTAINER_WRAP, "relative z-10 flex flex-col items-center gap-8 text-center")}>
          <div className="flex max-w-2xl flex-col gap-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C99532]">
              Instant Project Verification
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl md:text-5xl text-balance">
              Got a project name? Check it now.
            </h2>
            <p className="text-base text-[#D1D9D5] md:text-lg">
              Type what the broker or hoarding told you to view official booked units, deadlines, and builder filings.
            </p>
          </div>

          <div className="w-full max-w-2xl text-left">
            <HeroSearch id="hero-search-bottom" map={false} className="shadow-2xl" />
          </div>
        </div>
      </section>

      {/* 9. Minimal Editorial Footer */}
      <footer className="border-t border-[#E8E2D8] bg-white py-8 text-xs text-[#68736D]">
        <div className={cn(CONTAINER_WRAP, "flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left")}>
          <div>
            <p className="font-semibold text-[#243A32]">NiveshGhar &mdash; Property Intelligence Platform</p>
            <p className="mt-0.5">Data source: Gujarat RERA public portal &middot; Indexed count as of {COUNTED_ON}</p>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/search" className="hover:text-[#124638] underline underline-offset-2">
              All Projects
            </Link>
            <Link href="/map" className="hover:text-[#124638] underline underline-offset-2">
              Map Explorer
            </Link>
            <p className="text-[11px] text-[#68736D]/80">&copy; {new Date().getFullYear()} NiveshGhar. Not legal advice.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
