import "maplibre-gl/dist/maplibre-gl.css";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { gujaratStyle, overviewLayers } from "./gujarat-style";
import L from "leaflet";
import maplibregl, { type StyleSpecification } from "maplibre-gl";
import { PMTiles, Protocol } from "pmtiles";
import { detailLayers, inspectPlaces } from "./gujarat-details";

const protocol = new Protocol();
maplibregl.addProtocol("pmtiles", protocol.tile);

export function attachGujaratLayer(map: L.Map, root: string, dark: boolean, failed: () => void) {
  const context = document.createElement("canvas").getContext("webgl2");
  if (!context) throw new Error("WebGL 2 is unavailable");
  context.getExtension("WEBGL_lose_context")?.loseContext();
  const base = new URL(root, window.location.origin).href.replace(/\/$/, "");
  const style: StyleSpecification = {
    version: 8,
    glyphs: base + "/fonts/{fontstack}/{range}.pbf",
    sprite: base + "/sprites/v4/" + (dark ? "dark" : "light"),
    sources: {
      gujarat: { type: "vector", url: "pmtiles://" + base + "/gujarat.pmtiles" },
    },
    layers: gujaratStyle(dark),
  };
  // Leaflet owns the gestures, overlays and camera. MapLibre draws only the base.
  const layer = maplibreGL({
    style,
    interactive: false,
    pixelRatio: Math.min(1.5, window.devicePixelRatio || 1),
    fadeDuration: 0,
    attributionControl: {
      customAttribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · <a href="https://protomaps.com">Protomaps</a>',
    },
  });
  try {
    layer.addTo(map);
  } catch (error) {
    // The adapter appends a container before WebGL initialization.
    layer.getContainer()?.remove();
    throw error;
  }
  // Leaflet's CSS zoom scales the previous WebGL frame down before
  // MapLibre gets its new camera, exposing the edges of the canvas.
  const threshold = map.options.zoomAnimationThreshold;
  map.options.zoomAnimationThreshold = 0;
  const gl = layer.getMaplibreMap();
  // Older storage releases contain just the basemap. Keep it usable without the supplement.
  let disposed = false;
  let stopInspecting: (() => void) | undefined;
  const overviewUrl = base + "/streets.pmtiles";
  const overview = protocol.get(overviewUrl) ?? new PMTiles(overviewUrl);
  protocol.add(overview);
  const overviewReady = overview.getHeader().then(() => true, () => false);
  gl.once("load", async () => {
    if (!(await overviewReady) || disposed) return;
    gl.addSource("overview", { type: "vector", url: "pmtiles://" + overviewUrl });
    for (const spec of overviewLayers(dark)) gl.addLayer(spec, "buildings");
  });
  const detailsUrl = base + "/details.pmtiles";
  const details = protocol.get(detailsUrl) ?? new PMTiles(detailsUrl);
  protocol.add(details);
  const ready = details.getHeader().then(() => true, () => false);
  gl.once("load", async () => {
    if (!(await ready) || disposed) return;
    gl.addSource("details", { type: "vector", url: "pmtiles://" + detailsUrl });
    // Let the regional labels take over only when the supplement is available.
    gl.setLayoutProperty("places_subplace", "visibility", "none");
    gl.setLayoutProperty("pois", "visibility", "none");
    for (const spec of detailLayers(dark)) {
      gl.addLayer(spec, spec.type === "line" ? "address_label" : "places_region");
    }
    stopInspecting = inspectPlaces(map, gl, L.popup({ maxWidth: 255 }));
  });
  const onError = (event: { sourceId?: string }) => {
    if (event.sourceId === "gujarat") failed();
  };
  gl.on("error", onError);
  return () => {
    gl.off("error", onError);
    disposed = true;
    stopInspecting?.();
    map.options.zoomAnimationThreshold = threshold;
    layer.remove();
  };
}
