import assert from "node:assert/strict";
import test from "node:test";
import { classifyProperty, type Signals } from "./property-types";

const base: Signals = {
  name: "Test", projectType: "Residential/Group Housing", usages: ["Residential"],
  blocks: [], numbered: false, tall: false,
};

test("unidentified homes stay unclassified", () => {
  assert.deepEqual(classifyProperty(base).propertyTypes, []);
  assert.deepEqual(classifyProperty({ ...base, name: "Village Square" }).propertyTypes, []);
  assert.deepEqual(classifyProperty({ ...base, name: "Villa Apartments" }).propertyTypes, []);
});

test("explicit RERA usage takes precedence and supports mixed projects", () => {
  assert.deepEqual(classifyProperty({ ...base, name: "City Villa", usages: ["Flat", "Office", "Shop", "Flat"] }),
    { propertyTypes: ["flat", "shop", "office"], source: "rera", confidence: 100 });
  assert.deepEqual(classifyProperty({ ...base, usages: ["Row-house/Tenament"] }).propertyTypes, ["row-house"]);
  assert.deepEqual(classifyProperty({ ...base, projectType: "Plotted Development", usages: [] }).propertyTypes, ["plot"]);
});

test("inferred residential type preserves other uses", () => {
  for (const name of ["Kalhaar Bungalows", "PRATHAM VILLA"]) {
    assert.deepEqual(classifyProperty({ ...base, name, usages: ["Residential", "Shop"] }),
      { propertyTypes: ["villa", "shop"], source: "inferred", confidence: 85 });
  }
  assert.deepEqual(classifyProperty({ ...base, numbered: true, tall: true }).propertyTypes, ["flat"]);
  assert.deepEqual(classifyProperty({ ...base, name: "Villa", tall: true }).propertyTypes, []);
});
