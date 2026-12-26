import assert from "node:assert/strict";
import test from "node:test";

import { inventorySummary, inventoryWarnings, withUnitCategory } from "./inventory-summary";

const fetchedAt = "2026-02-10T00:00:00.000Z";
const unit = {
  category: "flat" as const, booked: true, flat: "101", block: "A", usage: "Residential",
  carpet: 100, extra: null, agreementDate: "2025-03-01",
};
const filing = {
  internalDevId: 1, developmentId: 12, rawType: "Flat", category: "flat" as const, fetchedAt,
  total: 2, booked: 1, completed: null, carpetM2: 210, exclusiveM2: null, terraceM2: 0,
};

test("areas and dated agreements only use valid values on the relevant units", () => {
  const units = [
    unit,
    { ...unit, flat: "102", carpet: 140, booked: false },
    { ...unit, flat: "103", carpet: null, agreementDate: "2026-02-11" },
    { ...unit, flat: "104", carpet: 0, agreementDate: "2025-02-29" },
    { ...unit, flat: "105", category: null },
    { ...unit, flat: "106", category: "other" as const },
  ];
  const { groups } = inventorySummary({ fetchedAt, units });
  const flat = groups.find((g) => g.category === "flat")!;
  assert.deepEqual([flat.count, flat.booked, flat.min, flat.max, flat.average], [4, 3, 100, 140, 120]);
  assert.deepEqual(flat.agreements, [["2025", 1]]);
  assert.equal(groups.find((g) => g.category === null)?.count, 1);
  assert.equal(groups.find((g) => g.category === "other")?.count, 1);
});

test("duplicate categories combine counts without fabricating missing areas", () => {
  const inventoryTypes = [filing, { ...filing, internalDevId: 2, carpetM2: null, terraceM2: 12 }];
  const result = inventorySummary({ fetchedAt, inventoryTypes, units: [] });
  assert.equal(result.groups.length, 1);
  assert.equal(result.total, 4);
  assert.equal(result.booked, 2);
  assert.equal(result.groups[0]?.filing?.carpet, null);
  assert.equal(result.groups[0]?.filing?.terrace, 12);
});

test("warnings name discrepant records and avoid treating incomplete counts as zero", () => {
  const records = { fetchedAt, units: [unit], inventoryTypes: [{ ...filing, total: null, booked: null }] };
  assert.deepEqual(inventoryWarnings(records, null), []);
  const warnings = inventoryWarnings(records, { total: 1, booked: 0, unbooked: 1, asOf: null, blocks: [] });
  assert.equal(warnings.length, 1);
  assert.match(warnings[0]!, /1 in the unit records, 0 in the quarterly filing/);
  assert.equal(inventoryWarnings({ ...records, inventoryTypes: [filing] }, null).length, 1);
});

test("legacy unit labels can refine usage without overwriting a category supplied by the API", () => {
  const oldUnit = { ...unit, flat: "BUNGLOW - 3", category: undefined };
  assert.equal(withUnitCategory(oldUnit).category, "bungalow");
  assert.equal(withUnitCategory({ ...oldUnit, usage: "Commercial" }).category, "commercial");
  assert.equal(withUnitCategory({ ...oldUnit, category: null }).category, null);
  assert.equal(withUnitCategory({ ...oldUnit, category: "villa" }).category, "villa");
});
