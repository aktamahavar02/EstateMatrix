import assert from "node:assert/strict";
import { DARK, LIGHT, layers } from "@protomaps/basemaps";
import { PMTiles } from "pmtiles";

const root = (process.argv[2] ?? "http://localhost:3001/gujarat-map").replace(/\/$/, "");
const url = root + "/gujarat.pmtiles";
const response = await fetch(url, { headers: { Range: "bytes=0-126" } });
assert.equal(response.status, 206, "Expected HTTP Range support");
assert.equal((await response.arrayBuffer()).byteLength, 127);
const archive = new PMTiles(url);
const header = await archive.getHeader();
assert.equal(header.maxZoom, 15);
const metadata = await archive.getMetadata();
const sources = new Set(metadata.vector_layers.map(layer => layer.id));
for (const [theme, flavor] of [["light", LIGHT], ["dark", DARK]]) {
  const style = layers("gujarat", flavor, { lang: "en" });
  for (const layer of style) {
    if (layer["source-layer"]) assert(sources.has(layer["source-layer"]), layer.id);
  }
  for (const suffix of [".json", ".png", "@2x.json", "@2x.png"]) {
    const asset = await fetch(root + "/sprites/v4/" + theme + suffix);
    assert(asset.ok && (await asset.arrayBuffer()).byteLength > 0, asset.url);
  }
}
for (const font of ["Regular", "Italic", "Medium"]) {
  const glyph = await fetch(root + "/fonts/Noto Sans " + font + "/0-255.pbf");
  assert(glyph.ok && (await glyph.arrayBuffer()).byteLength > 0, glyph.url);
}
for (const [city, lat, lng] of [
  ["Ahmedabad", 23.0225, 72.5714], ["Surat", 21.1702, 72.8311],
  ["Vadodara", 22.3072, 73.1812], ["Rajkot", 22.3039, 70.8022],
]) {
  for (const z of [7, 12, 15]) {
    const x = Math.floor((lng + 180) / 360 * 2 ** z);
    const y = Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) * 2 ** (z - 1));
    const tile = await archive.getZxy(z, x, y);
    assert(tile?.data.byteLength > 0, city + " at z" + z);
  }
  console.log(city, "OK at z7, z12 and z15");
}

// The supplemental archive is built separately from the raw OSM snapshot.
const details = new PMTiles(root + "/details.pmtiles");
const detailMeta = await details.getMetadata();
for (const layer of ["poi", "locality", "boundary", "district"]) {
  const spec = detailMeta.vector_layers.find(item => item.id === layer);
  assert(spec?.fields.label && spec.fields.osm, "Missing name or OSM reference in " + layer);
}
const poi = detailMeta.vector_layers.find(item => item.id === "poi");
for (const key of ["category", "opening_hours", "access", "name:gu", "operator"]) {
  assert(poi.fields[key], "Missing attribute " + key);
}
const ahmedabad = await details.getZxy(11, Math.floor((72.5714 + 180) / 360 * 2048),
  Math.floor((1 - Math.asinh(Math.tan(23.0225 * Math.PI / 180)) / Math.PI) * 1024));
assert(ahmedabad && Buffer.from(ahmedabad.data).includes("hospital"), "No Ahmedabad hospital tag");
console.log("Gujarat amenities, locality labels and boundaries OK");
for (const layer of ["infrastructure", "supports"]) {
  const spec = detailMeta.vector_layers.find(item => item.id === layer);
  assert(spec?.fields.kind, "Missing infrastructure classification in " + layer);
}
console.log("Gujarat paths, power lines and supports layers OK");
