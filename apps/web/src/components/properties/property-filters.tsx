"use client";
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@niveshghar/ui/components/accordion";
import { UNIT_CATEGORIES, UNIT_LABELS } from "@niveshghar/api/rera/inventory-types";
import { PROPERTY_TYPES, PROPERTY_LABELS } from "@niveshghar/api/rera/property-types";
import { PropertyTypeBeta } from "./property-type-badges";
import AreaChips from "./area-chips";
import { AREA_UNITS, type AreaUnit } from "@niveshghar/api/preferences";
import { type ReactNode, useRef, useState } from "react";
import { Button } from "@niveshghar/ui/components/button";
import { Checkbox } from "@niveshghar/ui/components/checkbox";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@niveshghar/ui/components/input-group";
import { Label } from "@niveshghar/ui/components/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@niveshghar/ui/components/select";

import { cn } from "@niveshghar/ui/lib/utils";

import { TYPE_MEANING } from "@niveshghar/api/rera/types";

import { AREA_UNIT_INFO, colorForKey, inrCompact, TYPE_ORDER } from "./constants";
import { BUDGET_STEPS, type FilterState, possessionYears, SIZE_STEPS, UNIT_COUNT_STEPS } from "./filters";
import TypeDot from "./type-dot";

function TypeSection({ title, count, beta, children }: {
  title: string;
  count: number;
  beta?: boolean;
  children: ReactNode;
}) {
  return (
    <AccordionItem value={title} className="shrink-0 border-0">
      <div className="flex items-center gap-2 [&>h3]:flex-1">
        <AccordionTrigger className="min-h-9 items-center gap-2 py-1 max-md:min-h-11">
          <span className="flex items-center gap-2">
            {title}
            {count > 0 && <span className="text-muted-foreground">{count} selected</span>}
          </span>
        </AccordionTrigger>
        {beta && <PropertyTypeBeta />}
      </div>
      <AccordionContent>
        <fieldset className="flex flex-col gap-2 pt-1 max-md:gap-0">
          <legend className="sr-only">{title}</legend>
          {children}
        </fieldset>
      </AccordionContent>
    </AccordionItem>
  );
}

const ANY = "any";
const CUSTOM = "custom";

/** A typed amount, in `unit` steps of `scale` (budget in lakh, size as shown). Enter or leaving the box keeps it. */
function CustomNumber({
  label,
  value,
  custom,
  onDone,
}: {
  label: string;
  value: number | null;
  custom: { unit: string; scale: number };
  onDone: (n: number | null | undefined) => void;
}) {
  const [text, setText] = useState(value == null ? "" : String(+(value / custom.scale).toFixed(2)));
  const commit = () => {
    const n = Number(text);
    // Empty clears the bound; anything else not a positive number leaves it as it was.
    onDone(text.trim() === "" ? null : Number.isFinite(n) && n > 0 ? Math.round(n * custom.scale * 100) / 100 : undefined);
  };
  return (
    <InputGroup>
      <InputGroupInput
        autoFocus
        type="number"
        inputMode="decimal"
        min={0}
        step="any"
        aria-label={label}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") onDone(undefined);
        }}
      />
      <InputGroupAddon align="inline-end">{custom.unit}</InputGroupAddon>
    </InputGroup>
  );
}

function Choice({
  label,
  anyLabel,
  value,
  options,
  format,
  onChange,
  custom,
}: {
  label: string;
  anyLabel: string;
  value: number | null;
  options: number[];
  format: (n: number) => string;
  onChange: (n: number | null) => void;
  /** Offer "Custom…", typed in `unit`. */
  custom?: { unit: string; scale: number };
}) {
  const [editing, setEditing] = useState(false);
  // "Custom…" swaps the trigger for a box once the list has closed. The list must not hand focus back on
  // closing: with the trigger gone, Base UI sends it to an earlier focused control (such as the unit picker),
  // and the box, losing focus, closes again.
  const wantsCustom = useRef(false);
  if (editing && custom)
    return (
      <CustomNumber
        label={label}
        value={value}
        custom={custom}
        onDone={(n) => {
          wantsCustom.current = false;
          setEditing(false);
          if (n !== undefined) onChange(n);
        }}
      />
    );
  // A typed value is not one of the steps, but still has to show as picked.
  const listed = value == null || options.includes(value) ? options : [...options, value].sort((a, b) => a - b);
  const items = [
    { value: ANY, label: anyLabel },
    ...listed.map((n) => ({ value: String(n), label: format(n) })),
    ...(custom ? [{ value: CUSTOM, label: "Custom…" }] : []),
  ];
  return (
    <Select
      value={value == null ? ANY : String(value)}
      onValueChange={(v) => {
        if (v === CUSTOM) wantsCustom.current = true;
        else onChange(v === ANY || v == null ? null : Number(v));
      }}
      onOpenChangeComplete={(open) => {
        // The flag stays set while the box shows: unmounting the list asks `finalFocus` once more.
        if (!open && wantsCustom.current) setEditing(true);
      }}
      items={items}
    >
      <SelectTrigger className="w-full" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent finalFocus={() => !wantsCustom.current}>
        <SelectGroup>
          {items.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** Two choices that cannot cross: each offers only values on its side of the other. */
function Range({
  legend,
  steps,
  format,
  min,
  max,
  onChange,
  action,
  custom,
}: {
  legend: string;
  custom: { unit: string; scale: number };
  /** Shown beside the legend, such as a unit picker. */
  action?: React.ReactNode;
  steps: number[];
  format: (n: number) => string;
  min: number | null;
  max: number | null;
  onChange: (min: number | null, max: number | null) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="flex w-full items-center justify-between gap-2 pb-1.5 text-xs font-medium">
        {legend}
        {action}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        <Choice
          label={`Minimum ${legend.toLowerCase()}`}
          anyLabel="No min"
          value={min}
          options={steps.filter((n) => max == null || n <= max)}
          format={format}
          custom={custom}
          // A typed bound can cross the other one, which then gives way.
          onChange={(n) => onChange(n, n != null && max != null && n > max ? null : max)}
        />
        <Choice
          label={`Maximum ${legend.toLowerCase()}`}
          anyLabel="No max"
          value={max}
          options={steps.filter((n) => min == null || n >= min)}
          format={format}
          custom={custom}
          onChange={(n) => onChange(n != null && min != null && n < min ? null : min, n)}
        />
      </div>
    </fieldset>
  );
}

export default function PropertyFilters({
  filters,
  unit,
  propertyCounts,
  showAreas,
  typeCounts,
  active,
  onChange,
  onClear,
  className,
}: {
  filters: FilterState;
  unit: AreaUnit;
  propertyCounts?: Record<string, number>;
  showAreas?: boolean;
  typeCounts: Map<string, number>;
  /** How many filters are on. */
  active: number;
  onChange: (next: FilterState) => void;
  onClear: () => void;
  className?: string;
}) {
  const set = (patch: Partial<FilterState>) => onChange({ ...filters, ...patch });
  // A picked size keeps its own unit; with none picked, the panel offers the user's chosen unit, else the profile one.
  const hasSize = filters.sizeMin != null || filters.sizeMax != null;
  const [picked, setPicked] = useState<AreaUnit | null>(null);
  const sizeUnit = hasSize ? filters.sizeUnit : (picked ?? unit);
  const pickUnit = (u: AreaUnit) => {
    setPicked(u);
    // Steps differ per unit, so a picked size cannot carry over.
    if (hasSize) set({ sizeUnit: u, sizeMin: null, sizeMax: null });
  };
  const unitItems = AREA_UNITS.map((u) => ({ value: u, label: AREA_UNIT_INFO[u].label }));

  const toggleType = (type: string, on: boolean) =>
    set({ types: on ? [...filters.types, type] : filters.types.filter((t) => t !== type) });

  return (
    <div className={cn("flex max-h-[45vh] flex-col gap-3 overflow-y-auto border p-3", className)}>
      {showAreas && (
        <AreaChips areas={filters.areas} onChange={(areas) => onChange({ ...filters, areas })} />
      )}
      <Accordion className="shrink-0">
        <TypeSection title="RERA inventory" count={filters.unitCategories.length}>
          <p className="text-xs text-muted-foreground">
            Matches any selected unit type reported to GujRERA. Projects without a matching filing are excluded.
            Price, size and booking filters apply to the whole project.
          </p>
          {UNIT_CATEGORIES.map((category) => (
            <Label key={category} className="flex items-center gap-2 py-1 text-sm font-normal max-md:min-h-10">
              <Checkbox
                checked={filters.unitCategories.includes(category)}
                onCheckedChange={(on) => set({
                  unitCategories: on === true
                    ? [...filters.unitCategories, category]
                    : filters.unitCategories.filter((c) => c !== category),
                })}
              />
              {UNIT_LABELS[category]}
            </Label>
          ))}
        </TypeSection>
      </Accordion>
      <Range
        legend="Budget"
        custom={{ unit: "₹ lakh", scale: 100_000 }}
        steps={BUDGET_STEPS}
        format={inrCompact}
        min={filters.budgetMin}
        max={filters.budgetMax}
        onChange={(budgetMin, budgetMax) => set({ budgetMin, budgetMax })}
      />
      <Range
        legend={`Unit size (${sizeUnit === "sqyd" ? "sq yd / var" : AREA_UNIT_INFO[sizeUnit].short})`}
        action={
          <Select value={sizeUnit} onValueChange={(v) => v && pickUnit(v as AreaUnit)} items={unitItems}>
            <SelectTrigger size="sm" className="h-7 text-xs" aria-label="Size unit">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {unitItems.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        }
        custom={{ unit: AREA_UNIT_INFO[sizeUnit].short, scale: 1 }}
        steps={SIZE_STEPS[sizeUnit]}
        format={(n) => n.toLocaleString("en-IN")}
        min={filters.sizeMin}
        max={filters.sizeMax}
        onChange={(sizeMin, sizeMax) => set({ sizeUnit, sizeMin, sizeMax })}
      />
      <Range
        legend="Total units"
        custom={{ unit: "units", scale: 1 }}
        steps={UNIT_COUNT_STEPS}
        format={(n) => n.toLocaleString("en-IN")}
        min={filters.unitsMin}
        max={filters.unitsMax}
        onChange={(unitsMin, unitsMax) =>
          set({ unitsMin: unitsMin && Math.round(unitsMin), unitsMax: unitsMax && Math.round(unitsMax) })
        }
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium">Possession by (RERA deadline)</span>
        <Choice
          label="Possession by"
          anyLabel="Any time"
          value={filters.possessionBy}
          options={possessionYears()}
          format={(year) => `End of ${year}`}
          onChange={(possessionBy) => set({ possessionBy })}
        />
      </div>

      <Accordion multiple className="shrink-0 gap-2">
        <TypeSection title="Property type" count={filters.propertyTypes.length} beta>
          <p className="text-xs text-muted-foreground">
            Based on RERA records and building details. Some types are inferred or missing.
          </p>
          {PROPERTY_TYPES.map((type) => (
            <Label key={type} className="flex items-center gap-2 py-1 text-sm font-normal max-md:min-h-10">
              <Checkbox
                checked={filters.propertyTypes.includes(type)}
                onCheckedChange={(on) => set({
                  propertyTypes: on === true
                    ? [...filters.propertyTypes, type]
                    : filters.propertyTypes.filter((t) => t !== type),
                })}
              />
              {PROPERTY_LABELS[type]}
              <span aria-hidden className="ml-auto text-xs tabular-nums text-muted-foreground">
                {propertyCounts ? (propertyCounts[type] ?? 0).toLocaleString("en-IN") : "…"}
              </span>
            </Label>
          ))}
        </TypeSection>

        <TypeSection title="RERA project type" count={filters.types.length}>
          {TYPE_ORDER.map((type) => (
            <Label key={type} className="flex items-start gap-2 py-1 text-sm font-normal max-md:min-h-10">
              <Checkbox
                className="mt-0.5"
                checked={filters.types.includes(type)}
                onCheckedChange={(on) => toggleType(type, on === true)}
              />
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="flex items-center gap-2">
                  <TypeDot color={colorForKey(type)} />
                  {type}
                  <span className="text-muted-foreground tabular-nums">{(typeCounts.get(type) ?? 0).toLocaleString("en-IN")}</span>
                </span>
                {/* What the RERA term means, in plain words. */}
                <span className="text-xs text-muted-foreground">{TYPE_MEANING[type]}</span>
              </span>
            </Label>
          ))}
        </TypeSection>
      </Accordion>

      <fieldset className="flex flex-col gap-2 max-md:gap-0">
        <legend className="pb-1.5 text-xs font-medium">Status</legend>
        <Label className="flex items-center gap-2 text-sm font-normal max-md:min-h-10">
          <Checkbox checked={filters.hideFullyBooked} onCheckedChange={(on) => set({ hideFullyBooked: on === true })} />
          Hide fully booked projects
        </Label>
        <Label className="flex items-center gap-2 text-sm font-normal max-md:min-h-10">
          <Checkbox checked={filters.recentOnly} onCheckedChange={(on) => set({ recentOnly: on === true })} />
          Updated on RERA in 2025 or later
        </Label>
        <Label className="flex items-center gap-2 text-sm font-normal max-md:min-h-10">
          <Checkbox checked={filters.hideProblems} onCheckedChange={(on) => set({ hideProblems: on === true })} />
          Hide projects with problems
        </Label>
      </fieldset>

      {active > 0 && (
        <Button variant="ghost" size="xs" className="self-start" onClick={onClear}>
          Clear filters
        </Button>
      )}
    </div>
  );
}
