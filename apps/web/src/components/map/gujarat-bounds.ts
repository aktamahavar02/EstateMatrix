import L from "leaflet";
// Simplified OpenStreetMap relation 1949080, © OpenStreetMap contributors (ODbL).
import coordinates from "./gujarat-rings.json";

const rings = coordinates as L.LatLngTuple[][];
export const gujaratBounds = L.latLngBounds(rings.flat());
export const gujaratMask: L.LatLngTuple[][] = [
  [[15, 63], [30, 63], [30, 80], [15, 80]], ...rings,
];

export function constrainGujarat(map: L.Map) {
  const size = map.getSize();
  if (!size.x || !size.y) return;
  // getBoundsZoom clamps against the old minimum, preventing zooming back
  // out after exiting fullscreen. Measure in world pixels instead.
  const span = map.project(gujaratBounds.getSouthEast(), 0)
    .subtract(map.project(gujaratBounds.getNorthWest(), 0));
  const min = Math.ceil(Math.log2(Math.max(size.x / span.x, size.y / span.y)));
  map.setMinZoom(Math.max(7, min));
  map.panInsideBounds(gujaratBounds, { animate: false });
}

// The bounding rectangle includes sea and neighbouring states. Snap an
// out-of-state centre to the nearest border reachable at this viewport size.
const projected = rings.map(ring => ring.map(p => L.CRS.EPSG3857.latLngToPoint(L.latLng(p), 0)));
export function keepCenterInGujarat(map: L.Map) {
  const center = map.project(map.getCenter(), 0);
  let inside = false;
  for (const ring of projected) {
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1]!, b = ring[i]!;
      if ((a.y > center.y) !== (b.y > center.y) &&
          center.x < a.x + (b.x - a.x) * (center.y - a.y) / (b.y - a.y)) inside = !inside;
    }
  }
  if (inside) return;
  const scale = map.getZoomScale(map.getZoom(), 0);
  const half = map.getSize().divideBy(2 * scale);
  const allowed = L.bounds(map.project(gujaratBounds.getNorthWest(), 0).add(half),
    map.project(gujaratBounds.getSouthEast(), 0).subtract(half));
  let nearest: L.Point | undefined;
  let distance = Infinity;
  for (const ring of projected) {
    for (let i = 1; i < ring.length; i++) {
      const segment = L.LineUtil.clipSegment(ring[i - 1]!, ring[i]!, allowed);
      if (!segment) continue;
      const point = L.LineUtil.closestPointOnSegment(center, ...segment);
      const d = point.distanceTo(center);
      if (d < distance) {
        distance = d;
        nearest = point;
      }
    }
  }
  // A narrow allowed rectangle may lie entirely within the state.
  if (!nearest) {
    const middle = allowed.getCenter();
    if (middle.distanceTo(center) * scale > 2) map.panTo(map.unproject(middle, 0), { animate: false });
    return;
  }
  if (distance * scale > 2) map.panTo(map.unproject(nearest, 0), { animate: false });
}
