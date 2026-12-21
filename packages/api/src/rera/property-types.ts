export const PROPERTY_TYPES = ["flat", "villa", "row-house", "plot", "shop", "office"] as const;
export type PropertyType = (typeof PROPERTY_TYPES)[number];
export const PROPERTY_LABELS: Record<PropertyType, string> = {
  flat: "Flat / Apartment",
  villa: "Villa / Bungalow",
  "row-house": "Row house / Tenement",
  plot: "Plot",
  shop: "Shop",
  office: "Office",
};

export type Signals = {
  name: string;
  projectType: string | null;
  usages: string[];
  blocks: string[];
  tall: boolean;
  numbered: boolean;
};

const reported = new Map<string, PropertyType>([
  ["Flat", "flat"], ["Bungalow", "villa"], ["Row-house/Tenament", "row-house"],
  ["Row-house/Tenement", "row-house"], ["Plot", "plot"], ["Shop", "shop"], ["Office", "office"],
]);

// Scores describe evidence strength, not a measured probability. For mixed projects
// use the weakest evidence so an inferred home never inherits a shop's certainty.
export function classifyProperty(s: Signals) {
  const types = new Set<PropertyType>();
  if (s.projectType === "Plotted Development") types.add("plot");
  for (const usage of s.usages) {
    const type = reported.get(usage);
    if (type) types.add(type);
  }
  let confidence = types.size ? 100 : 0;
  const residential = s.usages.includes("Residential") ||
    (s.projectType === "Residential/Group Housing" && !s.usages.length);
  if (residential && !types.has("flat") && !types.has("villa") && !types.has("row-house")) {
    const text = [s.name, ...s.blocks].join(" | ");
    const row = /\b(?:row[ -]?houses?|ten[ae]ments?)\b/i.test(text);
    const villa = /\b(?:villas?|bungalows?|bunglows?)\b/i.test(text);
    const apartment = /\b(?:apartments?|flats?)\b/i.test(text);
    if (Number(row) + Number(villa) + Number(apartment) === 1 && (apartment || !s.tall)) {
      types.add(row ? "row-house" : villa ? "villa" : "flat");
      confidence = 85;
    } else if (!row && !villa && s.numbered && (s.tall || s.projectType === "Residential/Group Housing")) {
      types.add("flat");
      confidence = s.tall ? 80 : 70;
    }
  }
  return {
    propertyTypes: PROPERTY_TYPES.filter((type) => types.has(type)),
    source: confidence === 100 ? "rera" : confidence ? "inferred" : null,
    confidence: confidence || null,
  };
}
