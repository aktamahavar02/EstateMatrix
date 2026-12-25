#!/usr/bin/env bash
# Supply a Gujarat Protomaps v4 PMTiles archive or a state boundary GeoJSON.
set -euo pipefail
cd "$(dirname "$0")/.."
source_file=${1:?Pass gujarat.pmtiles or a Gujarat boundary GeoJSON}
dest=apps/web/public/gujarat-map
assets=028c18f713baecad011301ff7a69acc39bcc2ae7
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
case "$source_file" in
  *.geojson)
    build=${PROTOMAPS_BUILD:?Set PROTOMAPS_BUILD to a daily build date, e.g. 20261222}
    pmtiles extract "https://build.protomaps.com/$build.pmtiles" "$work/gujarat.pmtiles" --region="$source_file" --maxzoom=15
    source_file="$work/gujarat.pmtiles"
    ;;
  *.pmtiles) ;;
  *) echo 'Expected .pmtiles or .geojson' >&2; exit 1 ;;
esac
pmtiles verify "$source_file"
curl -fsSL "https://codeload.github.com/protomaps/basemaps-assets/tar.gz/$assets" -o "$work/assets.tar.gz"
echo "57e40e8c512bd8042d0a3a251f19d0d1c8523ad963c666c3c6643bada4dc92d0  $work/assets.tar.gz" | sha256sum -c -
tar -xzf "$work/assets.tar.gz" -C "$work" "basemaps-assets-$assets/fonts" "basemaps-assets-$assets/sprites/v4" "basemaps-assets-$assets/README.md"
curl -fsSL https://raw.githubusercontent.com/tangrams/icons/master/LICENSE.md -o "$work/basemaps-assets-$assets/sprites/LICENSE.md"
echo "46d0ca73c10d7366ef7bf3932d8508267096393ccc9ef3a41d1b1d1fe37023f1  $work/basemaps-assets-$assets/sprites/LICENSE.md" | sha256sum -c -
mkdir -p "$dest"
cp -R "$work/basemaps-assets-$assets/"{fonts,sprites,README.md} "$dest/"
if [[ ! "$source_file" -ef "$dest/gujarat.pmtiles" ]]; then
  cp "$source_file" "$dest/gujarat.pmtiles"
fi
echo "Prepared $dest. Restart the web dev server to detect the archive."
