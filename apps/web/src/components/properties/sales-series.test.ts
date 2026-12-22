import assert from "node:assert/strict";
import test from "node:test";
import { salesSeries } from "./sales-series";

const point = (quarter: string | null, units: number) => ({ quarter, units, currentQuarter: "2026-Q4" });

test("fills quarterly gaps, excluding missing dates and the last partial quarter", () => {
  const result = salesSeries([point("2024-Q4", 8), point("2025-Q2", 12), point(null, 3)], "2025-06-12");
  assert.deepEqual(result?.points.map((p) => p.value), [8, 0, 12]);
  assert.equal(result?.average, 4);
  assert.equal(result?.missing, 3);
  assert.equal(result?.total, 20);
});

test("does not invent sales history without dates or with only one quarter", () => {
  assert.equal(salesSeries([point(null, 5)]), null);
  assert.equal(salesSeries([point("2023-Q1", 5)])?.average, null);
});

test("limits the graph to twelve quarters and average to four preceding quarters", () => {
  const result = salesSeries([point("2021-Q2", 12), point("2026-Q2", 20)], "2026-11-30");
  assert.equal(result?.points.length, 12);
  assert.equal(result?.average, 5);
});
