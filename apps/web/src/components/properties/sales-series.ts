const index = (q: string) => Number(q.slice(0, 4)) * 4 + Number(q.slice(-1)) - 1;
const label = (i: number) => `${Math.floor(i / 4)}-Q${i % 4 + 1}`;

// Dated agreements are grouped chronologically by the API. Avoid extending a
// stale filing to today, which would look like a long run of zero bookings.
export function salesSeries(
  data: { quarter: string | null; currentQuarter: string; units: number }[],
  asOf?: string | null,
) {
  const dated = data.filter((r) => r.quarter);
  const first = dated[0];
  if (!first?.quarter) return null;
  const units = new Map(dated.map((r) => [r.quarter, r.units]));
  const start = index(first.quarter);
  const current = index(first.currentQuarter);
  const last = index(dated.at(-1)!.quarter!);
  const latest = asOf ? Number(asOf.slice(0, 4)) * 4 + Math.floor((Number(asOf.slice(5, 7)) - 1) / 3) : last;
  const end = Math.min(current, Math.max(latest, last));
  const points = Array.from({ length: Math.min(12, end - start + 1) }, (_, i) => {
    const q = label(end - i);
    return { q, value: units.get(q) ?? 0 };
  }).reverse();
  const completed = points.slice(0, -1).slice(-4);
  const average = completed.length ? completed.reduce((sum, p) => sum + p.value, 0) / completed.length : null;
  const total = dated.reduce((sum, p) => sum + p.units, 0);
  const missing = data.find((r) => !r.quarter)?.units ?? 0;
  return { points, completed, average, total, missing };
}
