import type { AreaUnit } from "@niveshghar/api/preferences";
import { UNIT_LABELS, type UnitCategory } from "@niveshghar/api/rera/inventory-types";
import { AREA_UNIT_INFO } from "../constants";
import type { ProjectDetail } from "../detail";

export type Unit = ProjectDetail["units"][number];
export type CategoryFilter = UnitCategory | "unknown" | "all";
export const typeLabel = (category: Unit["category"]) => category ? UNIT_LABELS[category] : "Unknown";
export const unitKey = (u: Unit) => JSON.stringify([u.block, u.flat]);
export const blockLabel = (value: string) => /^block\b/i.test(value) ? value : `Block ${value}`;
export const unitLabel = (u: Unit) => [u.block && blockLabel(u.block), u.flat].filter(Boolean).join(" · ");
export const statusLabels = ["All", "Booked", "Unbooked"] as const;
export type Status = typeof statusLabels[number];
export const orderLabels = ["Unit number", "Smallest first", "Largest first"] as const;
export type Order = typeof orderLabels[number];
const numbers = new Intl.Collator("en-IN", { numeric: true });

export function choices(items: (string | null)[]) {
  return [...new Set(items.filter((x): x is string => !!x))].sort(numbers.compare);
}

const searchable = (text: string) => text.toLowerCase().replace(/[\s.·/-]+/gu, "");

export function filterUnits(units: Unit[], filters: {
  query: string; status: Status; block: string; usage: string; min: string; max: string;
  areaUnit: AreaUnit; order: Order; category?: CategoryFilter;
}) {
  const { query, status, block, usage, min, max, areaUnit, order } = filters;
  const needle = searchable(query);
  const { perSqm, decimals } = AREA_UNIT_INFO[areaUnit];
  return units.filter((u) => {
    if (filters.category && filters.category !== "all" && (u.category ?? "unknown") !== filters.category) return false;
    if (status !== "All" && u.booked !== (status === "Booked")) return false;
    if ((block && block !== u.block) || (usage && usage !== u.usage)) return false;
    if (needle && !searchable([unitLabel(u), u.usage, typeLabel(u.category)].join(" ")).includes(needle)) return false;
    if (!min && !max) return true;
    if (u.carpet == null) return false;
    // Match the rounded values that users see on their cards.
    const area = Number((u.carpet * perSqm).toFixed(decimals));
    return (!min || area >= Number(min)) && (!max || area <= Number(max));
  }).sort((a, b) => {
    if (order !== "Unit number" && a.carpet !== b.carpet) {
      if (a.carpet == null) return 1;
      if (b.carpet == null) return -1;
      return order === "Smallest first" ? a.carpet - b.carpet : b.carpet - a.carpet;
    }
    return numbers.compare(a.block, b.block) || numbers.compare(a.flat, b.flat);
  });
}

// Quote text and prevent spreadsheet applications from executing filed values as formulas.
function csvCell(value: string | number | null) {
  const text = String(value ?? "");
  const safe = /^\s*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function inventoryCsv(units: Unit[]) {
  return [
    ["Block", "Unit", "Unit type", "Type source", "Usage", "Booking status", "Carpet (m²)", "Balcony / terrace (m²)", "Agreement date"],
    ...units.map((u) => [u.block, u.flat, typeLabel(u.category), u.categorySource ?? "unknown", u.usage, u.booked ? "Booked" : "Unbooked", u.carpet, u.extra, u.agreementDate]),
  ].map((row) => row.map(csvCell).join(",")).join("\r\n");
}
