import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import { UNIT_LABELS } from "@niveshghar/api/rera/inventory-types";
import { PROPERTY_LABELS } from "@niveshghar/api/rera/property-types";
import { XIcon } from "lucide-react";
import { AREA_UNIT_INFO, inrCompact } from "./constants";
import type { FilterState } from "./filters";

export function ActiveFilters({ filters: f, change, clear }: {
  filters: FilterState; change: (filters: FilterState) => void; clear: () => void;
}) {
  const chips: [string, Partial<FilterState>][] = [];
  for (const category of f.unitCategories) {
    chips.push([`RERA inventory · ${UNIT_LABELS[category]}`, { unitCategories: f.unitCategories.filter((c) => c !== category) }]);
  }
  for (const type of f.propertyTypes) chips.push([PROPERTY_LABELS[type], { propertyTypes: f.propertyTypes.filter((t) => t !== type) }]);
  for (const type of f.types) chips.push([type, { types: f.types.filter((t) => t !== type) }]);
  for (const area of f.areas) chips.push([area, { areas: f.areas.filter((t) => t !== area) }]);
  const range = (low: number | null, high: number | null, format = (v: number) => String(v)) =>
    low != null && high != null ? `${format(low)}–${format(high)}` : low != null ? `≥ ${format(low)}` : `≤ ${format(high!)}`;
  if (f.budgetMin || f.budgetMax) chips.push([range(f.budgetMin, f.budgetMax, inrCompact), { budgetMin: null, budgetMax: null }]);
  if (f.sizeMin || f.sizeMax) chips.push([`${range(f.sizeMin, f.sizeMax)} ${AREA_UNIT_INFO[f.sizeUnit].short}`, { sizeMin: null, sizeMax: null }]);
  if (f.unitsMin || f.unitsMax) chips.push([`${range(f.unitsMin, f.unitsMax)} units`, { unitsMin: null, unitsMax: null }]);
  if (f.possessionBy) chips.push([`By ${f.possessionBy}`, { possessionBy: null }]);
  if (f.hideFullyBooked) chips.push(["Hide fully booked", { hideFullyBooked: false }]);
  if (f.recentOnly) chips.push(["Recent RERA update", { recentOnly: false }]);
  if (f.hideProblems) chips.push(["Hide problems", { hideProblems: false }]);
  if (!chips.length) return null;
  return (
    <div role="group" aria-label="Active filters" className="flex min-w-0 items-center gap-1.5 bg-background py-1 text-xs">
      <div className="flex min-w-0 gap-1.5 overflow-x-auto">
        {chips.map(([label, patch]) => (
          <Badge key={JSON.stringify(patch)} variant="outline"
            render={<Button variant="ghost" size="sm" type="button" />}
            className="h-7 rounded-full bg-muted/50 px-2.5 max-md:h-9"
            aria-label={`Remove ${label}`} onClick={() => change({ ...f, ...patch })}>
            {label}<XIcon aria-hidden />
          </Badge>
        ))}
      </div>
      <Button type="button" variant="link" size="sm" onClick={clear} className="shrink-0 px-1.5 underline max-md:h-9">Clear all</Button>
    </div>
  );
}
