#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
uv run --script scripts/gujarat-streets.py "${1:?Gujarat PBF}" "${2:?State polygon}" |
  tippecanoe -q -Z11 -z12 -r1 --no-tiny-polygon-reduction --no-feature-limit --no-tile-size-limit \
    --attribution='© OpenStreetMap contributors' -o "$work/streets.pmtiles"
pmtiles verify "$work/streets.pmtiles"
mv "$work/streets.pmtiles" apps/web/public/gujarat-map/
