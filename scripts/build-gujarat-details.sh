#!/usr/bin/env bash
# Requires uv, Tippecanoe 2.79+ and the PMTiles CLI.
set -euo pipefail
cd "$(dirname "$0")/.."
pbf=${1:?Supply a Gujarat OSM PBF extract}
region=${2:?Supply the Gujarat Polygon or MultiPolygon GeoJSON}
dest=apps/web/public/gujarat-map
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
uv run --script scripts/gujarat-details.py "$pbf" "$region" > "$work/features.geojsonl"
tippecanoe -q -Z6 -z15 -r1 --no-feature-limit --no-tile-size-limit \
  --attribution='© OpenStreetMap contributors' -o "$work/details.pmtiles" "$work/features.geojsonl"
pmtiles verify "$work/details.pmtiles"
mkdir -p "$dest"
mv "$work/details.pmtiles" "$dest/details.pmtiles"
