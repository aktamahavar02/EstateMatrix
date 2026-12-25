import type { LayerSpecification, Map as VectorMap } from "maplibre-gl";
import type L from "leaflet";

export function detailLayers(dark: boolean): LayerSpecification[] {
  const source = "details";
  const halo = dark ? "#14191f" : "#ffffff";
  const ink = dark ? "#f1f5f9" : "#24334a";
  const border = dark ? "#c4a6fc" : "#a685a8";
  const medical = dark ? "#ff9696" : "#b4233b";
  const text = { "text-halo-color": halo, "text-halo-width": 1.5 };
  const wire = dark ? "#a3a9b3" : "#898888";
  // Unclassified name-only nodes can repeat nearby place names at street scale.
  const namedFeature: import("maplibre-gl").FilterSpecification = ["any", ["!=", ["get", "group"], "landmark"], [">=", ["zoom"], 17]];
  return [
    {
      id: "trails", type: "line", source, "source-layer": "infrastructure",
      filter: ["==", "kind", "trail"],
      paint: { "line-color": dark ? "#deba87" : "#aa741d", "line-width": 1.3, "line-dasharray": [3, 2] },
    },
    {
      id: "power-lines", type: "line", source, "source-layer": "infrastructure",
      filter: ["in", "kind", "line", "minor_line"],
      paint: { "line-color": wire, "line-width": 0.85, "line-opacity": 0.82 },
    },
    {
      id: "power-supports", type: "circle", source, "source-layer": "supports",
      paint: { "circle-color": halo, "circle-stroke-color": wire, "circle-stroke-width": 1,
        "circle-radius": ["match", ["get", "kind"], "tower", 2, 1] },
    },
    {
      id: "admin-lines", type: "line", source, "source-layer": "boundary",
      paint: {
        "line-color": border, "line-opacity": 0.56, "line-dasharray": [5, 3],
        "line-width": ["step", ["get", "level"], 2, 5, 1.5, 6, 1, 8, 0.75],
      },
    },
    {
      id: "admin-names", type: "symbol", source, "source-layer": "district",
      maxzoom: 14,
      layout: {
        "text-field": ["get", "label"], "text-font": ["Noto Sans Medium"],
        "text-transform": "uppercase", "text-letter-spacing": 0.1, "text-padding": 12,
        "text-size": ["step", ["get", "level"], 13, 6, 11],
      },
      paint: { ...text, "text-color": border },
    },
    {
      id: "amenity-points", type: "circle", source, "source-layer": "poi", filter: namedFeature, minzoom: 13,
      paint: {
        "circle-color": ["match", ["get", "category"],
          ["hospital", "clinic", "pharmacy", "doctors", "dentist"], medical,
          ["park", "garden", "playground", "charging_station"], dark ? "#65db9d" : "#18824d",
          ["school", "college", "university"], dark ? "#f6ba78" : "#a95d10",
          dark ? "#b7c7d9" : "#53677c"],
        "circle-radius": ["interpolate", ["linear"], ["zoom"], 13, 1.5, 17, 3.5],
        "circle-stroke-color": halo, "circle-stroke-width": 1,
      },
    },
    {
      id: "amenity-names", minzoom: 14, type: "symbol", source, "source-layer": "poi", filter: namedFeature,
      layout: {
        "symbol-sort-key": ["match", ["get", "category"], "hospital", 0,
          ["school", "station", "college", "university"], 1, ["clinic", "pharmacy", "park"], 2, 3],
        "text-field": ["concat", ["match", ["get", "category"], ["hospital", "clinic", "pharmacy"], "+ ", ""],
          ["case", ["!=", ["get", "label"], ""], ["get", "label"],
            ["match", ["get", "category"], "hospital", "Hospital", "clinic", "Clinic",
              "charging_station", "EV charging", "pharmacy", "Pharmacy", "school", "School", ""]]],
        "text-font": ["Noto Sans Regular"], "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10, 17, 12],
        "text-variable-anchor": ["top", "bottom", "left", "right"], "text-radial-offset": 0.55,
        "text-max-width": 7, "text-padding": 8,
      },
      paint: { ...text, "text-color": ["match", ["get", "category"],
        ["hospital", "clinic", "pharmacy", "doctors", "dentist"], medical, ink] },
    },
    {
      id: "locality-names", type: "symbol", source, "source-layer": "locality",
      filter: ["!", ["in", ["get", "category"], ["literal", ["city", "town", "village", "country", "state"]]]],
      layout: {
        "text-field": ["get", "label"], "text-font": ["Noto Sans Medium"], "text-padding": 7,
        "text-size": ["interpolate", ["linear"], ["zoom"], 10, 10, 16, 14],
      },
      paint: { ...text, "text-color": ink },
    },
  ];
}

export function inspectPlaces(map: L.Map, gl: VectorMap, popup: L.Popup) {
  const inspect = (event: L.LeafletMouseEvent) => {
    if (!gl.getLayer("amenity-points") || event.sourceTarget !== map) return;
    const { x, y } = gl.project([event.latlng.lng, event.latlng.lat]);
    const [feature] = gl.queryRenderedFeatures([[x - 4, y - 4], [x + 4, y + 4]], {
      layers: ["amenity-points", "amenity-names", "locality-names", "admin-names", "admin-lines"],
    });
    if (!feature) return;
    const props = feature.properties;
    const body = document.createElement("div");
    const heading = document.createElement("strong");
    heading.textContent = props.label || (props.category ?? props.boundary).replaceAll("_", " ");
    body.append(heading);
    for (const [key, label] of Object.entries({
      category: "Type", boundary: "Boundary", "name:gu": "ગુજરાતી", operator: "Operator",
      "addr:street": "Street", "addr:postcode": "Postcode", opening_hours: "Hours",
      access: "Access", wheelchair: "Wheelchair", emergency: "Emergency", fee: "Fee",
      capacity: "Capacity", "charging_station:output": "Output", "fuel:cng": "CNG",
    })) {
      if (!props[key] || props[key] === heading.textContent) continue;
      const row = document.createElement("div");
      row.textContent = label + ": " + String(props[key]).replaceAll("_", " ");
      body.append(row);
    }
    popup.setLatLng(event.latlng).setContent(body).openOn(map);
  };
  map.on("click", inspect);
  return () => { map.off("click", inspect); popup.remove(); };
}
