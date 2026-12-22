"use client";
import { PropertyTypeBadges } from "./property-type-badges";
import { Badge } from "@niveshghar/ui/components/badge";
import { Building2Icon, MapPinIcon, MapPinOffIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import {
  AREA_UNIT_INFO,
  colorFor,
  hasLocation,
  inrCompact,
  pricePerArea,
  soldPercent,
  startingCost,
} from "./constants";
import { Photo } from "./photo";
import { ProjectMenu } from "./project-menu";
import CompareButton from "./compare-button";
import SaveButton from "./save-button";
import TypeDot from "./type-dot";
import type { Inventory, Property } from "./types";
import { useAreaUnit } from "./use-area-unit";

function costLabel(p: Property): string {
  if (startingCost(p) == null) return "Price n/a";
  if (p.costRange[0] === p.costRange[1]) return inrCompact(p.costRange[0]);
  return `${inrCompact(startingCost(p))} – ${inrCompact(Math.max(...p.costRange.map((c) => c ?? 0)))}`;
}

type ProjectProps = {
  footer?: React.ReactNode;
  p: Property;
  inventory: Inventory | undefined;
  current?: boolean;
  onSelect?: (p: Property) => void;
};

/** One project in a list. Without `onSelect`, a click opens the project's page. */
export default function ProjectRow({
  p,
  inventory,
  footer,
  current = false,
  onSelect,
}: ProjectProps) {
  const unit = useAreaUnit();
  return (
    // "Show more" can grow a list to thousands of rows: rows off screen skip layout and paint until scrolled to,
    // yet stay in find-in-page and the tab order. `auto` keeps each row's real height once it has been drawn.
    <li className="relative [content-visibility:auto] [contain-intrinsic-size:auto_96px]">
      <CompareButton compact projectId={p.id} className="absolute top-11 right-1.5 z-10 size-8 aria-pressed:bg-primary aria-pressed:text-primary-foreground max-md:top-12 max-md:size-10" />
      <SaveButton projectId={p.id} className="absolute top-1.5 right-1.5 z-10 max-md:size-10" />
      <div className="relative flex min-h-24 w-full flex-col gap-1 border-b py-2.5 pr-10 pl-3 max-md:pr-12 text-left hover:bg-muted has-[a:focus-visible]:bg-muted has-[a[aria-current]]:bg-muted">
        <ProjectMenu id={p.id} preview={onSelect ? () => onSelect(p) : undefined}>
          <Link
            href={`/projects/${p.id}`}
            aria-current={current ? "true" : undefined}
            // With `onSelect` it opens the preview. A link still, so a new tab goes straight to the full page.
            onClick={(e) => {
              if (!onSelect || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onSelect(p);
            }}
            aria-label={p.name}
            className="absolute inset-0 focus-visible:outline-none"
          />
        </ProjectMenu>
        <span className="flex items-center gap-2">
          <TypeDot color={colorFor(p.projectType)} />
          <span className="truncate text-sm font-medium">{p.name}</span>
        </span>
        <PropertyTypeBadges project={p} />
        <span className="flex items-center gap-1 truncate text-xs text-muted-foreground">
          {hasLocation(p) ? (
            <MapPinIcon className="size-3 shrink-0" />
          ) : (
            <MapPinOffIcon className="size-3 shrink-0" aria-hidden />
          )}
          <span className="truncate">{p.address ?? "No address"}</span>
          {!hasLocation(p) && <span className="shrink-0">· not on map</span>}
        </span>
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary" className="font-semibold text-primary">
            {costLabel(p)}
          </Badge>
          {soldPercent(inventory) != null && (
            <Badge variant="outline">{soldPercent(inventory)}% sold</Badge>
          )}
          {pricePerArea(p, unit) != null && (
            <Badge variant="outline">
              ₹{pricePerArea(p, unit)!.toLocaleString("en-IN")}/{AREA_UNIT_INFO[unit].short}
            </Badge>
          )}
          {/* Past the RERA deadline unfinished, or far behind on construction. */}
          {!!p.problems && (
            <Badge variant="destructive">{p.problems === 1 ? "1 problem" : `${p.problems} problems`}</Badge>
          )}
          <span className="truncate text-xs text-muted-foreground max-md:basis-full">{p.promoter ?? "—"}</span>
        </span>
      </div>
      {footer}
    </li>
  );
}

/** One project in a grid, led by its picture. A click opens the project's page. */
export function ProjectCard({ p, inventory, current, onSelect, footer }: ProjectProps) {
  const unit = useAreaUnit();
  const [broken, setBroken] = useState(false);
  const sold = soldPercent(inventory);
  const rate = pricePerArea(p, unit);
  return (
    <li className="relative flex flex-col border [content-visibility:auto] [contain-intrinsic-size:auto_300px]">
      <CompareButton compact projectId={p.id} className="absolute top-1.5 left-1.5 z-10 size-8 bg-background/90 aria-pressed:bg-primary aria-pressed:text-primary-foreground max-md:size-10" />
      <SaveButton projectId={p.id} className="absolute top-1.5 right-1.5 z-10 bg-background/80 max-md:size-10" />
      <div className="relative flex flex-1 flex-col has-[a[aria-current]]:bg-muted hover:bg-muted has-[a:focus-visible]:bg-muted">
        <ProjectMenu id={p.id} preview={onSelect ? () => onSelect(p) : undefined}>
          <Link
            href={`/projects/${p.id}`}
            aria-current={current ? "true" : undefined}
            // With `onSelect` it opens the preview. A link still, so a new tab goes straight to the full page.
            onClick={(e) => {
              if (!onSelect || e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              onSelect(p);
            }}
            aria-label={p.name}
            className="absolute inset-0 focus-visible:outline-none"
          />
        </ProjectMenu>
        <div className="pointer-events-none relative aspect-video w-full overflow-hidden bg-muted">
          {p.cover && !broken ? (
            <Photo
              src={p.cover}
              alt=""
              loading="lazy"
              className="size-full object-cover"
              onError={() => setBroken(true)}
            />
          ) : (
            <span className="flex size-full items-center justify-center text-muted-foreground" aria-hidden>
              <Building2Icon className="size-8" />
            </span>
          )}
        </div>
        <span className="flex flex-1 flex-col gap-1 p-2.5">
          <span className="flex items-center gap-2">
            <TypeDot color={colorFor(p.projectType)} />
            <span className="truncate text-sm font-medium">{p.name}</span>
          </span>
          <PropertyTypeBadges project={p} />
          <span className="truncate text-xs text-muted-foreground">{p.address ?? "No address"}</span>
          <span className="mt-auto flex flex-wrap items-center gap-1.5 pt-1">
            <Badge variant="secondary" className="font-semibold text-primary">
              {costLabel(p)}
            </Badge>
            {sold != null && <Badge variant="outline">{sold}% sold</Badge>}
            {rate != null && (
              <Badge variant="outline">
                ₹{rate.toLocaleString("en-IN")}/{AREA_UNIT_INFO[unit].short}
              </Badge>
            )}
            {!!p.problems && (
              <Badge variant="destructive">{p.problems === 1 ? "1 problem" : `${p.problems} problems`}</Badge>
            )}
          </span>
          <span className="truncate text-xs text-muted-foreground">{p.promoter ?? "—"}</span>
        </span>
      </div>
      {footer}
    </li>
  );
}
