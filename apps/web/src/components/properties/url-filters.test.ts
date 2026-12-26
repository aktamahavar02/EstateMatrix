import assert from "node:assert/strict";
import test from "node:test";
import { activeFilterCount, EMPTY_FILTERS, filterState, toCriteria } from "./filters";
import { filterParams, readUrlFilters } from "./url-filters";

const remembered = { filters: EMPTY_FILTERS, sort: "relevance" } as const;

test("GujRERA inventory links work without the inferred property type filter", () => {
  const { filters } = readUrlFilters(remembered, new URLSearchParams("inventory=SHOP,bungalow,invalid,shop"));
  assert.deepEqual(filters.unitCategories, ["bungalow", "shop"]);
  assert.deepEqual(toCriteria(filters).unitCategories, ["bungalow", "shop"]);
  assert.deepEqual(toCriteria(filters).propertyTypes, []);
  assert.equal(activeFilterCount(filters), 1);
  assert.equal(filterParams(filters, "relevance").inventory, "bungalow,shop");
});

test("unit type, beta classifier and project-wide criteria remain independent", () => {
  const input = new URLSearchParams("inventory=bungalow&property=villa&size=120-300&unit=sqm&hide=booked");
  const { filters } = readUrlFilters(remembered, input);
  const criteria = toCriteria(filters);
  assert.deepEqual(criteria.unitCategories, ["bungalow"]);
  assert.deepEqual(criteria.propertyTypes, ["villa"]);
  assert.equal(criteria.sizeMinM2, 120);
  assert.equal(criteria.sizeMaxM2, 300);
  assert.equal(criteria.hideFullyBooked, true);
  assert.equal(activeFilterCount(filters), 4);
  const params = filterParams(filters, "relevance");
  const link = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== null) link.set(key, value);
  assert.deepEqual(readUrlFilters(remembered, link).filters, filters);
});

test("legacy preferences load with no unit category and cleared links omit it", () => {
  const { unitCategories: _, ...old } = EMPTY_FILTERS;
  assert.deepEqual(filterState.parse(old).unitCategories, []);
  assert.equal(filterParams(EMPTY_FILTERS, "relevance").inventory, null);
});
