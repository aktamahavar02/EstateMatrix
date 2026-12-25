import { DARK, LIGHT, layers } from "@protomaps/basemaps";
import type { LayerSpecification } from "maplibre-gl";

export function gujaratStyle(dark: boolean): LayerSpecification[] {
  const palette = dark ? DARK : {
    ...LIGHT, water: "#aad3df", railway: "#636363", boundaries: "#b49bb5", earth: "#f1eee9", industrial: "#ebdce9", buildings: "#d9d0c9",
    major: "#ffdaa6", highway: "#fac38c", bridges_major: "#ffdaa6",
    bridges_highway: "#fac38c", roads_label_minor: "#333333", roads_label_major: "#252525",
  };
  const result: LayerSpecification[] = layers("gujarat", palette, { lang: "en" });
  for (const layer of result) {
    if (layer.id === "buildings" && layer.type === "fill") {
      layer.paint = { ...layer.paint, "fill-opacity": 0.95,
        "fill-outline-color": dark ? "#697079" : "#bca99c" };
    }
    if (layer.id === "roads_shields" && layer.type === "symbol") {
      // Indian highway numbers need their NH, SH or NE prefix.
      layer.filter = ["all", ["in", ["get", "kind"], ["literal", ["highway", "major_road"]]],
        ["has", "ref"], ["<=", ["length", ["to-string", ["get", "ref"]]], 6]];
      layer.layout = { ...layer.layout, "text-field": ["to-string", ["get", "ref"]],
        "text-size": 10, "icon-size": 1.15, "symbol-spacing": 300,
        "icon-image": ["concat", "generic_shield-", ["min", 5, ["length", ["to-string", ["get", "ref"]]]], "char"] };
      layer.paint = { "text-color": dark ? "#f8fafc" : "#493a30" };
    }
    if (layer.id === "roads_oneway" && layer.type === "symbol") {
      layer.minzoom = 14;
      layer.filter = ["in", ["get", "oneway"], ["literal", ["yes", "1", "-1"]]];
      layer.layout = { ...layer.layout, "icon-size": 0.74, "icon-rotate": ["case", ["==", ["get", "oneway"], "-1"], 270, 90], "symbol-spacing": 85 };
    }
    if (layer.type !== "line") continue;
    if (layer.id === "roads_rail" && layer.paint) {
      layer.paint["line-opacity"] = 0.88;
      layer.paint["line-width"] = ["interpolate", ["linear"], ["zoom"], 8, 0.5, 12, 1.6, 17, 5];
    }
    const match = /^roads_(?:bridges_|tunnels_)?(minor_service|minor|link|major|highway)(_casing(?:_late)?)?$/.exec(layer.id);
    if (!match) continue;
    const [, kind, casing] = match;
    const width = kind === "minor_service" ? 3 : kind === "minor" ? 5 : kind === "highway" ? 11 : 8;
    const paint = layer.paint ??= {};
    if (!dark && !casing && ["major", "highway", "link"].includes(kind)) {
      paint["line-color"] = ["match", ["get", "kind_detail"],
        ["motorway", "motorway_link"], "#e892a2", ["trunk", "trunk_link"], "#f9b29c",
        ["primary", "primary_link"], "#fcd6a4", ["secondary", "secondary_link"], "#f7fabf", "#ffffff"];
    }
    // Widen the casing gap with its road so the outline stays thin.
    const key = casing ? "line-gap-width" : "line-width";
    if (!paint[key]) continue;
    const roadWidth = (pixels: number) => kind === "major"
      ? (["match", ["get", "kind_detail"], "trunk", pixels * 1.3, "secondary", pixels * 0.85, "tertiary", pixels * 0.7, pixels] as import("maplibre-gl").ExpressionSpecification)
      : pixels;
    paint[key] = ["interpolate", ["linear"], ["zoom"],
      5, kind === "highway" ? 1 : 0, 12, kind === "highway" ? 4 : kind === "major" ? roadWidth(2.8) : 0.9,
      15, roadWidth(width), 18, roadWidth(width * 3)];
    if (casing && !dark) {
      paint["line-color"] = "#c6c1bc";
      paint["line-width"] = ["interpolate", ["linear"], ["zoom"], 9, 0, 12, 0.45, 15, 0.7, 18, 1.2];
    }
  }
  return result;
}

export function overviewLayers(dark: boolean): LayerSpecification[] {
  return [
    {
      id: "overview-buildings", type: "fill", source: "overview", "source-layer": "blocks",
      minzoom: 11, maxzoom: 15,
      paint: { "fill-color": dark ? "#48494b" : "#d0c9c4", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 13, 0.82, 15, 0] },
    },
    ...[true, false].map((outline): LayerSpecification => ({
      id: outline ? "overview-edges" : "overview-streets", type: "line",
      source: "overview", "source-layer": "streets", minzoom: 11, maxzoom: 14,
      paint: {
        "line-color": dark ? (outline ? "#27292c" : "#56585c") : (outline ? "#d3ceca" : "#ffffff"),
        "line-width": ["interpolate", ["linear"], ["zoom"], 11, outline ? 1.6 : 0.95, 14, outline ? 4 : 3],
      },
    })),
  ];
}
