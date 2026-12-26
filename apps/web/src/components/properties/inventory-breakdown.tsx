"use client";

import type { UnitCategory } from "@niveshghar/api/rera/inventory-types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@niveshghar/ui/components/accordion";
import { Alert, AlertDescription, AlertTitle } from "@niveshghar/ui/components/alert";
import { Button } from "@niveshghar/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@niveshghar/ui/components/card";
import { ArrowRightIcon, TriangleAlertIcon } from "lucide-react";
import { useMemo } from "react";

import { formatArea, formatUnitSize } from "./constants";
import type { ProjectDetail } from "./detail";
import type { Inventory } from "./types";
import { inventorySummary, inventoryWarnings } from "./units/inventory-summary";
import { UnitTypeIcon } from "./units/unit-type-icon";
import { useAreaUnit } from "./use-area-unit";

const number = (count: number | null) => count?.toLocaleString("en-IN") ?? "—";

export function InventoryWarnings({ detail, quarterly }: { detail: ProjectDetail; quarterly: Inventory | null }) {
  const warnings = useMemo(() => inventoryWarnings(detail, quarterly), [detail, quarterly]);
  if (!warnings.length) return null;
  return (
    <Alert className="border-warning/40 bg-warning/5">
      <TriangleAlertIcon className="text-warning" aria-hidden />
      <AlertTitle>Inventory records differ</AlertTitle>
      <AlertDescription>
        <ul className="flex flex-col gap-1">
          {warnings.map((message) => <li key={message}>{message}</li>)}
        </ul>
        <p>Filings may cover different dates. Confirm current availability with the developer.</p>
      </AlertDescription>
    </Alert>
  );
}

type Group = ReturnType<typeof inventorySummary>["groups"][number];

function CategoryDetails({ group }: { group: Group }) {
  const area = useAreaUnit();
  const { filing, agreements, min, max, average, carpetCount } = group;
  return (
    <AccordionContent className="flex flex-col gap-4 pb-4">
      {carpetCount > 0 && (
        <div className="flex flex-col gap-1">
          <h4 className="font-medium">Carpet area per unit</h4>
          <p className="tabular-nums">{formatUnitSize([min, max], area)} · Average {formatArea(average, area)}</p>
          <p className="text-muted-foreground">Based on {number(carpetCount)} of {number(group.count)} unit records.</p>
        </div>
      )}
      {filing && (
        <div className="flex flex-col gap-2">
          <h4 className="break-words font-medium">GujRERA type filing{filing.names && ` · ${filing.names}`}</h4>
          <dl className="grid grid-cols-2 gap-3 tabular-nums sm:grid-cols-3 [&_dt]:text-muted-foreground">
            <div><dt>Total units</dt><dd>{number(filing.total)}</dd></div>
            <div><dt>Booked</dt><dd>{number(filing.booked)}</dd></div>
            <div><dt>Completed</dt><dd>{number(filing.completed)}</dd></div>
            <div><dt>Total carpet area</dt><dd>{formatArea(filing.carpet, area)}</dd></div>
            <div><dt>Total exclusive area</dt><dd>{formatArea(filing.exclusive, area)}</dd></div>
            <div><dt>Total open terrace</dt><dd>{formatArea(filing.terrace, area)}</dd></div>
          </dl>
        </div>
      )}
      {agreements.length > 0 && (
        <div className="flex flex-col gap-1">
          <h4 className="font-medium">Agreements by year</h4>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 tabular-nums">
            {agreements.map(([year, count]) => (
              <div key={year} className="flex gap-2"><dt className="text-muted-foreground">{year}</dt><dd>{number(count)}</dd></div>
            ))}
          </dl>
          <p className="text-muted-foreground">Only currently booked units with valid agreement dates are counted.</p>
        </div>
      )}
      {!carpetCount && !filing && !agreements.length && <p>No areas or agreement dates reported for this type.</p>}
    </AccordionContent>
  );
}

export function InventoryBreakdown({ detail, onSelect }: {
  detail: ProjectDetail;
  onSelect: (category: UnitCategory) => void;
}) {
  const { groups, total } = useMemo(() => inventorySummary(detail), [detail]);
  const useUnits = groups.some((g) => g.count && g.category) || !detail.inventoryTypes?.length;
  const count = useUnits ? detail.units.length : total;
  const shown = groups.filter((g) => useUnits ? g.count : g.filing);
  if (!shown.length || (shown.length === 1 && !shown[0]?.category && !shown[0]?.filing)) return null;
  return (
    <Card className="min-w-0 lg:col-span-2">
      <CardHeader>
        <CardTitle>Units by type</CardTitle>
        <CardDescription>
          {useUnits ? "Individual unit records" : "GujRERA type filing"}{count != null && ` · ${number(count)} units`}.
          {" "}Expand a type for areas and filing details.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Accordion multiple>
          {shown.map((group) => {
            const { category, label, filing } = group;
            const size = useUnits ? group.count : filing?.total ?? null;
            const booked = useUnits ? group.booked : filing?.booked ?? null;
            const unbooked = size != null && booked != null && size >= booked ? size - booked : null;
            const share = size != null && count && size <= count ? (size / count * 100).toLocaleString("en-IN", { maximumFractionDigits: 1 }) : null;
            return (
              <AccordionItem key={category ?? "unknown"} value={category ?? "unknown"}>
                <div className="flex items-center gap-2 [&>h3]:min-w-0 [&>h3]:flex-1">
                  <AccordionTrigger className="min-w-0 items-center gap-2 py-3">
                    <UnitTypeIcon category={category} />
                    <span className="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm">{label} · {number(size)}{share && <span className="text-xs font-normal text-muted-foreground"> ({share}%)</span>}</span>
                      <span className="flex flex-wrap gap-x-3 gap-y-1 font-normal tabular-nums">
                        <span className="flex items-center gap-1"><span aria-hidden className="size-2 bg-(--chart-bookings)" />{number(booked)} booked</span>
                        <span className="flex items-center gap-1"><span aria-hidden className="size-2 bg-success" />{number(unbooked)} unbooked</span>
                      </span>
                    </span>
                  </AccordionTrigger>
                  {category && group.count > 0 && (
                    <Button size="sm" variant="outline" onClick={() => onSelect(category)} aria-label={`View ${label} units`}>
                      View <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  )}
                </div>
                <CategoryDetails group={group} />
              </AccordionItem>
            );
          })}
        </Accordion>
      </CardContent>
    </Card>
  );
}
