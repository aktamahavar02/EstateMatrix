import assert from "node:assert/strict";
import test from "node:test";
import { projectAreas } from "./detail-fetch";

test("uses registered project areas when standard fields are missing or zero", () => {
  assert.deepEqual(projectAreas({
    totAreaOfLand: null, totLandAreaForProjectUnderReg: "3703",
    totCarpetArea: 0, totCarpetAreaForProjectUnderReg: 3854.62,
    totAreaOfLandLayout: 8000,
  }), { landAreaM2: 3703, totalCarpetAreaM2: 3854.62 });
});

test("preserves reported areas and never substitutes the whole layout", () => {
  assert.deepEqual(projectAreas({
    totAreaOfLand: 120, totLandAreaForProjectUnderReg: 140,
    totCarpetArea: 90, totCarpetAreaForProjectUnderReg: 100,
  }), { landAreaM2: 120, totalCarpetAreaM2: 90 });
  assert.deepEqual(projectAreas({ totAreaOfLandLayout: 8000, totCarpetAreaUnderLayout: 7000 }),
    { landAreaM2: null, totalCarpetAreaM2: null });
});
