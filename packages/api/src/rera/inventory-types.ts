export const UNIT_CATEGORIES = ["flat", "bungalow", "villa", "row-house", "shop", "office", "plot", "showroom", "industrial-shed", "warehouse", "residential", "commercial", "other"] as const;
export type UnitCategory = typeof UNIT_CATEGORIES[number];
export const UNIT_LABELS: Record<UnitCategory, string> = { flat:"Flat",bungalow:"Bungalow",villa:"Villa","row-house":"Row house",shop:"Shop",office:"Office",plot:"Plot",showroom:"Showroom","industrial-shed":"Industrial shed",warehouse:"Warehouse",residential:"Residential",commercial:"Commercial",other:"Other" };
export function normalizeInventoryType(raw: unknown): UnitCategory | null {
  if (typeof raw !== "string") return null;
  const s = raw.trim().toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ");
  if (/\b(bungalow|bunglow|bungalows|bunglows)\b/.test(s)) return "bungalow";
  if (/\b(villa|villas)\b/.test(s)) return "villa";
  if (/row house|tenement/.test(s)) return "row-house";
  if (/\b(flat|flats|apartment|apartments)\b/.test(s)) return "flat";
  if (/\b(shop|shops|retail)\b/.test(s)) return "shop";
  if (/\b(office|offices)\b/.test(s)) return "office";
  if (/show ?room/.test(s)) return "showroom";
  if (/industrial shed/.test(s)) return "industrial-shed";
  if (/\b(warehouse|godown)\b/.test(s)) return "warehouse";
  if (/\b(plot|plots|plotting)\b/.test(s)) return "plot";
  if (s === "residential") return "residential";
  if (s === "commercial") return "commercial";
  if (s === "other") return "other";
  return null;
}
