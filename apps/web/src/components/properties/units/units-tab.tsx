"use client";

import { AREA_UNITS, type AreaUnit } from "@niveshghar/api/preferences";
import { UNIT_CATEGORIES, type UnitCategory } from "@niveshghar/api/rera/inventory-types";
import { Badge } from "@niveshghar/ui/components/badge";
import { Button } from "@niveshghar/ui/components/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@niveshghar/ui/components/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@niveshghar/ui/components/collapsible";
import { Empty, EmptyHeader, EmptyTitle } from "@niveshghar/ui/components/empty";
import { Input } from "@niveshghar/ui/components/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@niveshghar/ui/components/select";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@niveshghar/ui/components/sheet";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@niveshghar/ui/components/table";
import { ToggleGroup, ToggleGroupItem } from "@niveshghar/ui/components/toggle-group";
import { cn } from "@niveshghar/ui/lib/utils";
import { CalculatorIcon, DownloadIcon, Grid2X2Icon, SlidersHorizontalIcon, TableIcon, XIcon } from "lucide-react";
import { useMemo, useState, useSyncExternalStore } from "react";

import { AREA_UNIT_INFO, formatArea } from "../constants";
import { fmtDate, type ProjectDetail } from "../detail";
import { useAreaUnit } from "../use-area-unit";
import {
  blockLabel, choices, filterUnits, inventoryCsv, orderLabels, statusLabels, unitKey, unitLabel,
  typeLabel, type CategoryFilter, type Order, type Status, type Unit,
} from "./inventory";
import { UnitTypeIcon } from "./unit-type-icon";

const INITIAL_COUNT = 300;
const compact = () => window.matchMedia("(max-width: 767px)");
function subscribeCompact(update: () => void) {
  const media = compact();
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

function download(units: Unit[]) {
  const blob = new Blob(["\uFEFF", inventoryCsv(units)], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "gujrera-units.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function BookingDot({ booked }: { booked: boolean }) {
  return <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", booked ? "bg-(--chart-bookings)" : "bg-success")} />;
}

function BookingBadge({ booked }: { booked: boolean }) {
  return (
    <Badge variant={booked ? "outline" : "success"} className={booked ? "border-(--chart-bookings)/25 bg-(--chart-bookings)/10" : undefined}>
      <BookingDot booked={booked} />
      {booked ? "Booked" : "Unbooked"}
    </Badge>
  );
}

function Picker<T extends string>({ label, value, options, onChange, display }: {
  label: string; value: T; options: readonly T[]; onChange: (value: T) => void; display?: (value: T) => string;
}) {
  const items = options.map((v) => ({ value: v, label: display?.(v) ?? v }));
  return (
    <Select<T> value={value} items={items} onValueChange={(next) => { if (next != null) onChange(next); }}>
      <SelectTrigger aria-label={label} className="max-w-full max-md:h-10"><SelectValue /></SelectTrigger>
      <SelectContent><SelectGroup>
        {items.map((item) => <SelectItem key={item.value} value={item.value}>{item.label}</SelectItem>)}
      </SelectGroup></SelectContent>
    </Select>
  );
}

function UnitType({ unit }: { unit: Unit }) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 whitespace-normal text-xs">
      <UnitTypeIcon category={unit.category} />
      <span>{typeLabel(unit.category)}{unit.categorySource === "inventory-match" && " (inferred)"}</span>
    </span>
  );
}

function UnitTable({ units, area, onOpen, onRemove }: {
  units: Unit[]; area: AreaUnit; onOpen: (u: Unit) => void; onRemove?: (u: Unit) => void;
}) {
  return (
    <Table>
      <TableHeader><TableRow>
        <TableHead>Unit</TableHead>
        <TableHead>Type</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="text-right">Carpet</TableHead>
        <TableHead className="text-right">Balcony / terrace</TableHead>
        <TableHead>Usage</TableHead>
        <TableHead>Agreement date</TableHead>
        {onRemove && <TableHead><span className="sr-only">Remove</span></TableHead>}
      </TableRow></TableHeader>
      <TableBody>
        {units.map((u) => (
          <TableRow key={unitKey(u)} className="cursor-pointer" onClick={(event) => {
            if (!(event.target as HTMLElement).closest("button")) onOpen(u);
          }}>
            <TableCell>
              <Button variant="link" className="px-0" onClick={() => onOpen(u)}>{unitLabel(u)}</Button>
            </TableCell>
            <TableCell><UnitType unit={u} /></TableCell>
            <TableCell><BookingBadge booked={u.booked} /></TableCell>
            <TableCell className="text-right">{formatArea(u.carpet, area)}</TableCell>
            <TableCell className="text-right">{formatArea(u.extra, area)}</TableCell>
            <TableCell>{u.usage || "—"}</TableCell>
            <TableCell>{fmtDate(u.agreementDate)}</TableCell>
            {onRemove && <TableCell>
              <Button variant="ghost" size="icon-sm" aria-label={`Remove ${unitLabel(u)}`} onClick={() => onRemove(u)}><XIcon /></Button>
            </TableCell>}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

function UnitGrid({ units, area, grouped, onOpen }: {
  units: Unit[]; area: AreaUnit; grouped: boolean; onOpen: (u: Unit) => void;
}) {
  const groups = new Map<string, Unit[]>();
  for (const u of units) {
    const key = grouped ? u.block : "";
    const group = groups.get(key);
    if (group) group.push(u);
    else groups.set(key, [u]);
  }
  return [...groups].map(([block, rows]) => (
    <section key={block} className="flex flex-col gap-2">
      {(block || groups.size > 1) && <h3 className="text-xs font-medium text-muted-foreground">
        {block ? blockLabel(block) : "Other units"}
      </h3>}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(8rem,1fr))] gap-2">
        {rows.map((u) => (
          <Button key={unitKey(u)} variant="outline" aria-haspopup="dialog"
            aria-label={`Unit ${unitLabel(u)}, ${typeLabel(u.category)}${u.categorySource === "inventory-match" ? " (inferred)" : ""}, ${u.booked ? "Booked" : "Unbooked"}, carpet ${formatArea(u.carpet, area)}`}
            className="h-auto flex-col gap-1 py-3 max-md:h-auto" onClick={() => onOpen(u)}>
            <span className="w-full whitespace-normal break-words">{grouped ? u.flat : unitLabel(u)}</span>
            <UnitType unit={u} />
            <span className="text-xs text-muted-foreground tabular-nums">{formatArea(u.carpet, area)}</span>
            <BookingBadge booked={u.booked} />
          </Button>
        ))}
      </div>
    </section>
  ));
}

export type UnitActions = {
  initialCategory?: UnitCategory;
  onCalculate?: (areaM2: number, category?: UnitCategory | null) => void;
};

export function UnitInventory({ d, initialCategory, onCalculate }: UnitActions & { d: ProjectDetail }) {
  const preferred = useAreaUnit();
  const [override, setOverride] = useState<AreaUnit>();
  const area = override ?? preferred;
  const small = useSyncExternalStore(subscribeCompact, () => compact().matches, () => false);
  const [view, setView] = useState<"grid" | "table">("grid");
  const [all, setAll] = useState(false);
  const [status, setStatus] = useState<Status>("All");
  const [category, setCategory] = useState<CategoryFilter>(initialCategory ?? "all");
  const [order, setOrder] = useState<Order>("Unit number");
  const [query, setQuery] = useState("");
  const [block, setBlock] = useState("");
  const [usage, setUsage] = useState("");
  const [min, setMin] = useState("");
  const [max, setMax] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [compare, setCompare] = useState<string[]>([]);
  const units = d.units;
  const counts = useMemo(() => {
    const byType = new Map<CategoryFilter, number>();
    for (const u of units) {
      const key = u.category ?? "unknown";
      byType.set(key, (byType.get(key) ?? 0) + 1);
    }
    return byType;
  }, [units]);
  const categories: CategoryFilter[] = [...UNIT_CATEGORIES, "unknown" as const].filter((key) => counts.has(key) || key === category);
  const blocks = useMemo(() => choices(units.map((u) => u.block)), [units]);
  const usages = useMemo(() => choices(units.map((u) => u.usage)), [units]);
  const booked = units.filter((u) => u.booked).length;
  const item = units.find((u) => unitKey(u) === selected);
  const compared = units.filter((u) => compare.includes(unitKey(u)));
  const inComparison = selected != null && compare.includes(selected);
  const rows = useMemo(() => filterUnits(units, { status, order, query, block, usage, min, max, category, areaUnit: area }),
    [units, status, order, query, block, usage, min, max, category, area]);
  const visible = all ? rows : rows.slice(0, INITIAL_COUNT);
  const filterCount = [block, usage, min, max].filter(Boolean).length;
  function clear() {
    setCategory("all"); setStatus("All"); setQuery(""); setBlock(""); setUsage(""); setMin(""); setMax("");
  }
  function open(u: Unit) { setSelected(unitKey(u)); }
  function remove(u: Unit) { setCompare(compare.filter((key) => key !== unitKey(u))); }
  function setArea(next: AreaUnit) {
    const conversion = AREA_UNIT_INFO[next].perSqm / AREA_UNIT_INFO[area].perSqm;
    const convert = (value: string) => value && String(Number((Number(value) * conversion).toFixed(AREA_UNIT_INFO[next].decimals)));
    setMin(convert(min)); setMax(convert(max)); setOverride(next);
  }
  const areaPicker = <Picker label="Area unit" value={area} options={AREA_UNITS} onChange={setArea} display={(v) => AREA_UNIT_INFO[v].short} />;

  return (
    <Card className="min-w-0">
      <CardHeader>
        <CardTitle>Unit inventory</CardTitle>
        <CardDescription>Carpet areas and booking status from GujRERA, retrieved {fmtDate(d.fetchedAt)}. Confirm current availability with the developer.</CardDescription>
      </CardHeader>
      <CardContent className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ToggleGroup aria-label="Booking status" variant="outline" spacing={0} value={[status]}
            onValueChange={([v]) => { if (v) setStatus(v); }} className="max-w-full flex-wrap max-sm:grid max-sm:w-full max-sm:grid-cols-[0.7fr_1fr_1.2fr]">
            {statusLabels.map((s) => (
              <ToggleGroupItem key={s} value={s} className="max-sm:h-12 max-sm:flex-col max-sm:gap-0">
                <span className="flex items-center gap-1">
                  {s !== "All" && <BookingDot booked={s === "Booked"} />}{s}
                </span>
                <span className="tabular-nums">{s === "All" ? units.length : s === "Booked" ? booked : units.length - booked}</span>
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <div className="flex flex-wrap items-center gap-2">
            {areaPicker}
            <ToggleGroup aria-label="Unit view" variant="outline" spacing={0} value={[view]} onValueChange={([v]) => { if (v) setView(v); }}>
              <ToggleGroupItem value="grid" className="max-md:h-10"><Grid2X2Icon />Grid</ToggleGroupItem>
              <ToggleGroupItem value="table" className="max-md:h-10"><TableIcon />Table</ToggleGroupItem>
            </ToggleGroup>
          </div>
        </div>
        {(categories.length > 1 || category !== "all") && (
          <ToggleGroup aria-label="Unit type" variant="outline" value={[category]}
            className="max-w-full flex-wrap" onValueChange={([v]) => setCategory(v ?? "all")}>
            <ToggleGroupItem value="all" className="max-md:h-10">All types</ToggleGroupItem>
            {categories.map((key) => {
              const kind = key === "unknown" || key === "all" ? null : key;
              return (
                <ToggleGroupItem key={key} value={key} className="max-md:h-10">
                  <UnitTypeIcon category={kind} />
                  {typeLabel(kind)} <span className="tabular-nums">{counts.get(key) ?? 0}</span>
                </ToggleGroupItem>
              );
            })}
          </ToggleGroup>
        )}
        <Collapsible className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <Input type="search" aria-label="Search units" placeholder="Search unit, block, type or usage" className="min-w-40 flex-1 max-sm:basis-full"
              value={query} onChange={(e) => setQuery(e.target.value)} />
            <Picker label="Sort units" options={orderLabels} value={order} onChange={setOrder} />
            <CollapsibleTrigger render={<Button variant="outline" />}>
              <SlidersHorizontalIcon />Filters{filterCount > 0 && ` (${filterCount})`}
            </CollapsibleTrigger>
            {rows.length > 0 && !!(filterCount || query || status !== "All" || category !== "all") && <Button variant="ghost" onClick={clear}>Clear filters</Button>}
          </div>
          <CollapsibleContent className="flex flex-wrap items-center gap-2">
            {blocks.length > 1 && <Picker label="Block" value={block} options={["", ...blocks]} onChange={setBlock} display={(v) => v ? blockLabel(v) : "All blocks"} />}
            {usages.length > 1 && <Picker label="Usage" value={usage} options={["", ...usages]} onChange={setUsage} display={(v) => v || "All usages"} />}
            <span className="text-xs text-muted-foreground">Carpet ({AREA_UNIT_INFO[area].short})</span>
            <Input aria-label="Minimum carpet area" type="number" min="0" step="any" placeholder="Min" className="w-24" value={min} onChange={(e) => setMin(e.target.value)} />
            <Input aria-label="Maximum carpet area" type="number" min="0" step="any" placeholder="Max" className="w-24" value={max} onChange={(e) => setMax(e.target.value)} />
          </CollapsibleContent>
        </Collapsible>
        {compared.length > 0 && (
          <section className="flex min-w-0 flex-col gap-1">
            <h3 className="text-sm font-medium">Compare units ({compared.length}/3)</h3>
            <UnitTable units={compared} area={area} onOpen={open} onRemove={remove} />
          </section>
        )}
        {rows.length === 0 ? (
          <Empty role="status">
            <EmptyHeader><EmptyTitle>No units match these filters</EmptyTitle></EmptyHeader>
            <Button variant="outline" onClick={clear}>Clear filters</Button>
          </Empty>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span role="status">Showing {visible.length} of {rows.length} units</span>
              <Button size="sm" variant="ghost" onClick={() => download(rows)}><DownloadIcon />Export CSV</Button>
            </div>
            {view === "grid"
              ? <UnitGrid units={visible} grouped={order === "Unit number"} area={area} onOpen={open} />
              : <UnitTable units={visible} area={area} onOpen={open} />}
          </>
        )}
        {rows.length > INITIAL_COUNT && <Button variant="outline" className="self-start" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? `Show first ${INITIAL_COUNT} units` : `Show all ${rows.length} units`}
        </Button>}
      </CardContent>
      <Sheet open={!!item} onOpenChange={(isOpen) => { if (!isOpen) setSelected(null); }}>
        {item && (
          <SheetContent side={small ? "bottom" : "right"} className="max-h-[90dvh] overflow-y-auto md:max-h-dvh">
            <SheetHeader className="gap-2 pr-12">
              <SheetTitle className="break-words">{unitLabel(item)}</SheetTitle>
              <SheetDescription>{item.usage || "Unit details"} · GujRERA record retrieved {fmtDate(d.fetchedAt)}</SheetDescription>
              <div className="flex flex-wrap items-center gap-2">
                <UnitType unit={item} />
                <BookingBadge booked={item.booked} />
              </div>
              {item.categorySource === "inventory-match" && (
                <p className="text-muted-foreground">Type inferred from the project's inventory. Confirm the specific unit with the developer.</p>
              )}
            </SheetHeader>
            <div className="flex flex-col gap-3 border-y p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">Area breakdown</h3>{areaPicker}
              </div>
              <dl className="grid grid-cols-[1fr_auto] gap-3 text-right tabular-nums [&_dt]:text-left [&_dt]:text-muted-foreground">
                <dt>Carpet area</dt><dd>{item.carpet == null ? "Not reported" : formatArea(item.carpet, area)}</dd>
                <dt>Balcony / terrace</dt><dd>{item.extra == null ? "Not reported" : formatArea(item.extra, area)}</dd>
              </dl>
              <p className="text-muted-foreground">Individual plot and built-up areas are unavailable in this unit record.</p>
            </div>
            {item.agreementDate && <p className="flex justify-between p-4"><span className="text-muted-foreground">Agreement date</span>{fmtDate(item.agreementDate)}</p>}
            <SheetFooter>
              {onCalculate && item.carpet != null && item.carpet > 0 && (
                <Button onClick={() => { if (item.carpet != null) { setSelected(null); onCalculate(item.carpet, item.category ?? null); } }}>
                  <CalculatorIcon />Calculate cost for this unit
                </Button>
              )}
              <Button variant="outline" disabled={!inComparison && compared.length >= 3}
                onClick={() => {
                  if (inComparison) remove(item);
                  else setCompare([...compared.map(unitKey), unitKey(item)]);
                  setSelected(null);
                }}>
                {inComparison ? "Remove from comparison" : compared.length >= 3 ? "Comparison full (3 units)" : "Add to comparison"}
              </Button>
            </SheetFooter>
          </SheetContent>
        )}
      </Sheet>
    </Card>
  );
}
