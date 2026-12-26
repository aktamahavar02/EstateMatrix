import { UNIT_CATEGORIES } from "@niveshghar/api/rera/inventory-types";
import { PROPERTY_TYPES } from "@niveshghar/api/rera/property-types";
import type { ProjectCriteria } from "@niveshghar/api/rera/types";
import { toast } from "sonner";
import { z } from "zod";

import { AREA_UNIT_INFO, TYPE_ORDER } from "./constants";

/** What the filter panel holds. Sizes stay in the unit they were picked in, so the choices shown still match. */
export const filterState = z.object({
  unitCategories: z.array(z.enum(UNIT_CATEGORIES)).default([]),
  propertyTypes: z.array(z.enum(PROPERTY_TYPES)).default([]),
  types: z.array(z.string()).transform((types) => types.filter((t) => TYPE_ORDER.includes(t))),
  budgetMin: z.number().positive().nullable(),
  budgetMax: z.number().positive().nullable(),
  sizeUnit: z.enum(["sqm", "sqft", "sqyd"]),
  sizeMin: z.number().positive().nullable(),
  sizeMax: z.number().positive().nullable(),
  unitsMin: z.number().int().positive().nullable().default(null),
  unitsMax: z.number().int().positive().nullable().default(null),
  possessionBy: z.number().int().nullable(),
  hideFullyBooked: z.boolean(),
  recentOnly: z.boolean(),
  // Defaulted so filters remembered before this existed still load.
  hideProblems: z.boolean().default(false),
  areas: z.array(z.string()).default([]),
});
export type FilterState = z.infer<typeof filterState>;

export const EMPTY_FILTERS: FilterState = {
  unitCategories: [],
  propertyTypes: [],
  types: [],
  budgetMin: null,
  budgetMax: null,
  sizeUnit: "sqm",
  sizeMin: null,
  sizeMax: null,
  unitsMin: null,
  unitsMax: null,
  possessionBy: null,
  hideFullyBooked: false,
  recentOnly: false,
  hideProblems: false,
  areas: [],
};

export { BUDGET_STEPS, possessionYears, SIZE_STEPS, UNIT_COUNT_STEPS } from "@niveshghar/api/rera/format";

export function activeFilterCount(f: FilterState): number {
  return [
    f.unitCategories.length > 0,
    f.propertyTypes.length > 0,
    f.types.length > 0,
    f.budgetMin != null || f.budgetMax != null,
    f.sizeMin != null || f.sizeMax != null,
    f.unitsMin != null || f.unitsMax != null,
    f.possessionBy != null,
    f.hideFullyBooked,
    f.recentOnly,
    f.hideProblems,
    f.areas.length > 0,
  ].filter(Boolean).length;
}

export function toCriteria(f: FilterState): ProjectCriteria {
  const toM2 = (n: number | null) => (n != null ? n / AREA_UNIT_INFO[f.sizeUnit].perSqm : null);
  return {
    unitCategories: [...f.unitCategories].sort(),
    propertyTypes: [...f.propertyTypes].sort(),
    types: [...f.types].sort(),
    budgetMin: f.budgetMin,
    budgetMax: f.budgetMax,
    sizeMinM2: toM2(f.sizeMin),
    sizeMaxM2: toM2(f.sizeMax),
    unitsMin: f.unitsMin,
    unitsMax: f.unitsMax,
    possessionByYear: f.possessionBy,
    hideFullyBooked: f.hideFullyBooked,
    recentOnly: f.recentOnly,
    hideProblems: f.hideProblems,
    areas: [...f.areas].sort(),
  };
}

/** Clears every filter at once, with an Undo, since setting several back by hand is tedious. */
export function clearFilters(current: FilterState, set: (next: FilterState) => void) {
  set(EMPTY_FILTERS);
  toast("Filters cleared", { action: { label: "Undo", onClick: () => set(current) } });
}
