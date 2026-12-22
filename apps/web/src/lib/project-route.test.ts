import assert from "node:assert/strict";
import test from "node:test";
import { mapSearchHref, projectsUrl, projectView } from "./project-route";

test("legacy routes preserve repeated values, RERA types and selected projects", () => {
  const href = mapSearchHref({ type: "Residential/Group Housing", area: ["Bopal", "Gota"], project: "3534", view: "map" });
  const url = new URL(href, "https://example.org");
  assert.equal(url.pathname, "/search");
  assert.equal(url.searchParams.has("view"), false);
  assert.equal(url.searchParams.get("type"), "Residential/Group Housing");
  assert.deepEqual(url.searchParams.getAll("area"), ["Bopal", "Gota"]);
  assert.equal(url.searchParams.get("project"), "3534");
  assert.equal(mapSearchHref({}), "/search");
  assert.equal(projectView("map"), null);
});

test("switching views keeps query, sort and filters while clearing map preview", () => {
  let href = "https://example.org/projects?view=map&q=Bopal&sort=ppsf-asc&hide=booked%2Cold&project=3534";
  for (const view of ["grid", "list", "map"] as const) {
    href = projectsUrl(href, view, " Bopal ");
    const params = new URL(href).searchParams;
    assert.equal(new URL(href).pathname, view === "map" ? "/search" : "/projects");
    assert.equal(params.get("view"), view === "map" ? null : view);
    assert.equal(params.get("q"), "Bopal");
    assert.equal(params.get("hide"), "booked,old");
    assert.equal(params.get("sort"), "ppsf-asc");
    assert.equal(params.has("project"), false);
  }
  assert.equal(new URL(projectsUrl(href, "map", "")).searchParams.has("q"), false);
  assert.equal(projectView("unknown"), null);
});
