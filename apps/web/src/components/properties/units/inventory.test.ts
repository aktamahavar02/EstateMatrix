import assert from "node:assert/strict";
import test from "node:test";
import { filterUnits, inventoryCsv, type Unit } from "./inventory";

const base: Unit = {
  block: "A", flat: "10", usage: "Residential", booked: true,
  carpet: 156.38, extra: 26.89, agreementDate: "2025-09-12",
};
const units = [
  base,
  { ...base, flat: "2", booked: false, carpet: null, agreementDate: null },
  { ...base, block: "B", flat: "10", carpet: 100, usage: "Shop" },
];
const filters: Parameters<typeof filterUnits>[1] = {
  status: "All", order: "Unit number", areaUnit: "sqm", min: "", max: "", block: "", usage: "", query: "",
};

test("unit number ordering is numeric within each block", () => {
  assert.deepEqual(filterUnits(units, filters), [units[1], base, units[2]]);
});

test("block and flat can be searched together with spaces or punctuation", () => {
  for (const query of ["A 10", "a-10", "BLOCK A · 10"]) {
    assert.deepEqual(filterUnits(units, { ...filters, query }), [base]);
  }
  assert.deepEqual(filterUnits(units, { ...filters, status: "Unbooked", block: "A", usage: "Residential" }), [units[1]]);
});

test("unknown area sorts last both ways and is excluded from area filters", () => {
  assert.deepEqual(filterUnits(units, { ...filters, order: "Smallest first" }), [units[2], base, units[1]]);
  assert.deepEqual(filterUnits(units, { ...filters, order: "Largest first" }), [base, units[2], units[1]]);
  assert.deepEqual(filterUnits(units, { ...filters, min: "0" }), [base, units[2]]);
});

test("inclusive area filters use the displayed square feet and square yards", () => {
  assert.deepEqual(filterUnits(units, { ...filters, areaUnit: "sqft", min: "1683", max: "1683" }), [base]);
  assert.deepEqual(filterUnits(units, { ...filters, areaUnit: "sqyd", min: "119.6", max: "119.6" }), [units[2]]);
});

test("CSV escapes quotes, preserves commas and neutralizes formula-like values", () => {
  const csv = inventoryCsv([{ ...base, flat: '=SUM(1,2)', block: 'East, "A"' }]);
  assert.ok(csv.includes(`"East, ""A""","'=SUM(1,2)"`));
});

test("inventory categories combine with booking status and distinguish unknown from other", () => {
  const shop: Unit = { ...base, category: "shop", categorySource: "unit" };
  const flat: Unit = { ...base, flat: "11", booked: false, category: "flat", categorySource: "inventory-match" };
  const other: Unit = { ...base, flat: "12", category: "other" };
  const mixed = [shop, flat, other, units[1]!];
  assert.deepEqual(filterUnits(mixed, { ...filters, category: "flat", status: "Unbooked" }), [flat]);
  assert.deepEqual(filterUnits(mixed, { ...filters, category: "shop", status: "Unbooked" }), []);
  assert.deepEqual(filterUnits(mixed, { ...filters, category: "unknown" }), [units[1]]);
  assert.deepEqual(filterUnits(mixed, { ...filters, category: "other" }), [other]);
  assert.deepEqual(filterUnits(mixed, { ...filters, query: "flat" }), [flat]);
  assert.ok(inventoryCsv(mixed).includes("inventory-match"));
});
