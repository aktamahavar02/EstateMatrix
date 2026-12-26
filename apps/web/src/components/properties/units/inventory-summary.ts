import { normalizeInventoryType, UNIT_CATEGORIES, UNIT_LABELS, type UnitCategory } from "@niveshghar/api/rera/inventory-types";
import type { ProjectDetail } from "../detail";
import type { Inventory } from "../types";

type InventoryRow = NonNullable<ProjectDetail["inventoryTypes"]>[number];
type Records = Pick<ProjectDetail, "inventoryTypes" | "units" | "fetchedAt">;

// Older detail responses carry the original unit number and usage but no category fields.
// Never replace an explicit classification (including a deliberate unknown) from the API.
export function withUnitCategory(unit: ProjectDetail["units"][number]) {
  if (unit.category !== undefined || unit.categorySource) return unit;
  const usage = normalizeInventoryType(unit.usage);
  const label = normalizeInventoryType(unit.flat);
  const compatible = usage === "residential" ? ["flat", "bungalow", "villa", "row-house"]
    : usage === "commercial" ? ["shop", "showroom", "office", "warehouse"] : [];
  const category = label && (!usage || compatible.includes(label)) ? label : usage;
  return { ...unit, category, categorySource: category ? "unit" as const : "unknown" as const };
}

// A missing number on one filing row must not turn an incomplete subtotal into a project total.
function sum(rows: InventoryRow[], key: "total" | "booked" | "completed" | "carpetM2" | "exclusiveM2" | "terraceM2") {
  let total = 0;
  for (const row of rows) {
    const value = row[key];
    if (value == null || !Number.isFinite(value) || value < 0) return null;
    total += value;
  }
  return rows.length ? total : null;
}

export function inventorySummary(detail: Records) {
  const filed = detail.inventoryTypes ?? [];
  const categories: (UnitCategory | null)[] = [...UNIT_CATEGORIES, null];
  const groups = categories.flatMap((category) => {
    const rows = filed.filter((row) => row.category === category);
    const units = detail.units.filter((u) => (u.category ?? null) === category);
    if (!rows.length && !units.length) return [];
    const carpets = units.flatMap((u) => u.carpet != null && u.carpet > 0 ? [u.carpet] : []);
    const booked = units.filter((u) => u.booked);
    const years = new Map<string, number>();
    for (const { agreementDate } of booked) {
      if (!agreementDate || agreementDate < "2000-01-01" || agreementDate > detail.fetchedAt.slice(0, 10)) continue;
      const date = new Date(agreementDate);
      if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== agreementDate) continue;
      const year = agreementDate.slice(0, 4);
      years.set(year, (years.get(year) ?? 0) + 1);
    }
    return [{
      category,
      label: category ? UNIT_LABELS[category] : "Unknown",
      count: units.length,
      booked: booked.length,
      carpetCount: carpets.length,
      average: carpets.length ? carpets.reduce((a, b) => a + b, 0) / carpets.length : null,
      min: carpets.length ? Math.min(...carpets) : null,
      max: carpets.length ? Math.max(...carpets) : null,
      agreements: [...years].sort(([a], [b]) => a.localeCompare(b)),
      filing: rows.length ? {
        names: [...new Set(rows.map((r) => r.rawType).filter(Boolean))].join(", "),
        total: sum(rows, "total"),
        booked: sum(rows, "booked"),
        completed: sum(rows, "completed"),
        carpet: sum(rows, "carpetM2"),
        exclusive: sum(rows, "exclusiveM2"),
        terrace: sum(rows, "terraceM2"),
      } : null,
    }];
  });
  return { groups, total: sum(filed, "total"), booked: sum(filed, "booked") };
}

export function inventoryWarnings(detail: Records, quarterly: Inventory | null) {
  const { groups, total, booked } = inventorySummary(detail);
  const messages: string[] = [];
  const sources = [
    ...(total != null || booked != null ? [{ name: "type filing", total, booked }] : []),
    ...(detail.units.length ? [{
      name: "unit records", total: detail.units.length, booked: detail.units.filter((u) => u.booked).length,
    }] : []),
    ...(quarterly ? [{ name: "quarterly filing", total: quarterly.total, booked: quarterly.booked }] : []),
  ];
  for (const key of ["total", "booked"] as const) {
    const known = sources.filter((s) => s[key] != null);
    if (new Set(known.map((s) => s[key])).size > 1) {
      const counts = known.map((s) => `${s[key]?.toLocaleString("en-IN")} in the ${s.name}`);
      messages.push(`${key === "total" ? "Total" : "Booked"} units differ. ${counts.join(", ")}.`);
    }
  }
  for (const { label, filing, count, booked: unitBooked } of groups) {
    if (!filing) continue;
    if (filing.total != null && ((filing.booked ?? 0) > filing.total || (filing.completed ?? 0) > filing.total)) {
      messages.push(`${label} inventory has a booked or completed count above the filed total.`);
    } else if (groups.length > 1 && count && filing.total != null && filing.total !== count) {
      messages.push(`${label} count differs. ${filing.total} in the type filing, ${count} in the unit records.`);
    } else if (groups.length > 1 && count && filing.booked != null && filing.booked !== unitBooked) {
      messages.push(`${label} bookings differ. ${filing.booked} in the type filing, ${unitBooked} in the unit records.`);
    }
  }
  return messages;
}
