import { UNIT_CATEGORIES } from "@niveshghar/api/rera/inventory-types";
import { PROPERTY_TYPES } from "@niveshghar/api/rera/property-types";
import { type SortKey, sortOptions, TYPE_ORDER } from "./constants";
import { EMPTY_FILTERS, type FilterState } from "./filters";

/**
 * The filter panel and sort in the query string, shared by the map and the home list. A link that names any
 * of them is followed exactly, with everything it leaves out at the default; with none named, the filters
 * remembered in this browser apply, and are written into the URL so the page can be shared as seen.
 */
const KEYS = ["inventory", "property", "type", "area", "budget", "size", "units", "unit", "by", "hide", "sort"] as const;
const SORTS = new Set<string>(sortOptions("sqm").map((o) => o.value));
const HIDE = { booked: "hideFullyBooked", old: "recentOnly", problems: "hideProblems" } as const;

const positive = (s: string | undefined) => {
  const n = Number(s);
  return s && Number.isFinite(n) && n > 0 ? n : null;
};
/** "min-max", either side empty. */
const range = (s: string | null) => {
  const [lo, hi] = (s ?? "").split("-");
  return { min: positive(lo), max: positive(hi) };
};
const rangeText = (min: number | null, max: number | null) => (min == null && max == null ? null : `${min ?? ""}-${max ?? ""}`);

export function readUrlFilters(
  remembered: { filters: FilterState; sort: SortKey },
  p: Pick<URLSearchParams, "get" | "has">,
): { filters: FilterState; sort: SortKey } {
  if (!KEYS.some((k) => p.has(k))) return remembered;
  const inventory = (p.get("inventory") ?? "").split(",").map((value) => value.trim().toLowerCase());
  const properties = (p.get("property") ?? "").split(",").map((t) => t === "bungalow" ? "villa" : t);
  const budget = range(p.get("budget"));
  const size = range(p.get("size"));
  const units = range(p.get("units"));
  const unit = p.get("unit");
  const by = Number(p.get("by"));
  const hide = new Set((p.get("hide") ?? "").split(","));
  const sort = p.get("sort") ?? "";
  return {
    filters: {
      ...EMPTY_FILTERS,
      unitCategories: UNIT_CATEGORIES.filter((type) => inventory.includes(type)),
      propertyTypes: PROPERTY_TYPES.filter((type) => properties.includes(type)),
      types: (p.get("type") ?? "").split(",").filter((t) => TYPE_ORDER.includes(t)),
      budgetMin: budget.min,
      budgetMax: budget.max,
      sizeUnit: unit === "sqft" || unit === "sqyd" ? unit : "sqm",
      sizeMin: size.min,
      sizeMax: size.max,
      unitsMin: units.min && Math.round(units.min),
      unitsMax: units.max && Math.round(units.max),
      possessionBy: Number.isInteger(by) && by > 2000 ? by : null,
      hideFullyBooked: hide.has("booked"),
      recentOnly: hide.has("old"),
      hideProblems: hide.has("problems"),
      areas: (p.get("area") ?? "").split(",").map((a) => a.trim()).filter(Boolean).slice(0, 10),
    },
    sort: SORTS.has(sort) ? (sort as SortKey) : "relevance",
  };
}

export function filterParams(f: FilterState, sort: SortKey): Record<(typeof KEYS)[number], string | null> {
  const size = rangeText(f.sizeMin, f.sizeMax);
  return {
    inventory: f.unitCategories.join(",") || null,
    property: f.propertyTypes.join(",") || null,
    type: f.types.length ? f.types.join(",") : null,
    area: f.areas.length ? f.areas.join(",") : null,
    budget: rangeText(f.budgetMin, f.budgetMax),
    size,
    units: rangeText(f.unitsMin, f.unitsMax),
    unit: size ? f.sizeUnit : null,
    by: f.possessionBy != null ? String(f.possessionBy) : null,
    hide:
      (Object.keys(HIDE) as (keyof typeof HIDE)[])
        .filter((k) => f[HIDE[k]])
        .join(",") || "none",
    sort: sort === "relevance" ? null : sort,
  };
}
