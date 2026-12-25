# OpenStreetMap for NiveshGhar
22 December 2026

## Decision

Pilot nearby clinics, gardens, playgrounds and sports centres. Add an optional map layer for substations and wastewater plants. Verify public access before describing anything as public. Show distance and data date. Missing records should read “No mapped locations found”. Avoid excluding projects by default or scoring neighbourhoods based on incomplete data.

## Gujarat coverage sample

Source © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, [Geofabrik Western Zone](https://download.geofabrik.de/asia/india/western-zone.html), western-zone-261221.osm.pbf, replication timestamp 2026-12-21 21:22:51 UTC.

Each column counts matching OSM objects within approximately 12 km of a city centre using an equirectangular distance estimate. Centres in column order are (23.0225, 72.5714), (21.1702, 72.8311), (22.3072, 73.1812), (22.3039, 70.8022). Count nodes by position and ways by first vertex, exclude relations. No deduplication or verification of operating status. These are data coverage indicators, not citywide totals or a complete inventory.

| Tag value or condition | Ahmedabad | Surat | Vadodara | Rajkot |
|---|---:|---:|---:|---:|
| bakery | 15 | 4 | 0 | 1 |
| bicycle_parking | 2 | 1 | 0 | 0 |
| car_repair | 3 | 1 | 1 | 4 |
| car_wash | 2 | 1 | 1 | 1 |
| charging_station | 0 | 0 | 2 | 0 |
| childcare | 0 | 1 | 0 | 0 |
| clinic | 104 | 209 | 100 | 22 |
| cng | 2 | 1 | 1 | 0 |
| community_centre | 11 | 6 | 1 | 1 |
| construction | 71 | 43 | 2 | 0 |
| convenience | 7 | 2 | 2 | 0 |
| coworking | 2 | 0 | 0 | 0 |
| crossing | 159 | 68 | 8 | 5 |
| dairy | 9 | 0 | 2 | 0 |
| dentist | 20 | 58 | 8 | 6 |
| doctors | 27 | 26 | 6 | 3 |
| drinking_water | 3 | 7 | 6 | 0 |
| dry_cleaning | 1 | 0 | 0 | 0 |
| fire_station | 6 | 2 | 2 | 0 |
| fitness_centre | 14 | 2 | 4 | 1 |
| fuel | 54 | 49 | 53 | 8 |
| garden | 67 | 12 | 17 | 15 |
| greengrocer | 2 | 0 | 0 | 1 |
| hardware | 1 | 0 | 0 | 0 |
| hospital | 753 | 766 | 376 | 154 |
| hotel | 46 | 9 | 9 | 17 |
| industrial | 111 | 75 | 29 | 20 |
| kindergarten | 0 | 1 | 0 | 0 |
| landfill | 1 | 0 | 2 | 0 |
| laundry | 1 | 0 | 0 | 0 |
| library | 21 | 4 | 5 | 1 |
| marketplace | 12 | 2 | 3 | 2 |
| park | 219 | 55 | 65 | 28 |
| parking | 61 | 15 | 18 | 8 |
| pet | 1 | 0 | 0 | 0 |
| pharmacy | 8 | 4 | 4 | 0 |
| pharmacy24 | 0 | 1 | 0 | 0 |
| playground | 50 | 11 | 8 | 2 |
| police | 31 | 6 | 3 | 4 |
| publicparking | 1 | 0 | 1 | 0 |
| recycling | 1 | 0 | 0 | 0 |
| school | 70 | 18 | 27 | 6 |
| sports_centre | 33 | 6 | 7 | 1 |
| station | 49 | 67 | 7 | 4 |
| street_lamp | 42 | 0 | 0 | 0 |
| substation | 26 | 60 | 32 | 29 |
| supermarket | 29 | 15 | 4 | 2 |
| swimming_pool | 43 | 10 | 14 | 6 |
| toilets | 51 | 4 | 36 | 0 |
| wastewater_plant | 5 | 2 | 2 | 1 |
| water | 108 | 35 | 107 | 25 |
| water_tower | 16 | 8 | 6 | 3 |

Special rows count fuel stations with fuel:cng=yes, parking with access=yes and pharmacies with opening_hours=24/7 respectively. Coworking combines office=coworking and amenity=coworking_space.

## EV charging

Only two amenity=charging_station objects in this sample. Both include a brand and capacity. One lists access and output. The other lists a connector and hours. Treat capacity as unverified. Check [OSM charging tags](https://wiki.openstreetmap.org/wiki/Tag:amenity%3Dcharging_station). Use separate labels for nearby charging, in-project charging and live availability. Verify [BEE EV Yatra](https://www.beeindia.gov.in/WriteReadData/L45218/9263057796208091.pdf#page=85) or operator access and redistribution rights before integrating. A live status needs a timestamped feed such as [OCPI Locations](https://github.com/ocpi/ocpi/blob/master/mod_locations.asciidoc).

## Self-hosting sequence

1. Keep Leaflet and the existing provider toggle. Replace repeated public Overpass lookups in scripts/fetch-nearby.ts and packages/api/src/rera/nearby.ts with a scheduled offline import. Preserve the existing local place search. Start with a weekly snapshot and retain the previous version for rollback.
2. Import selected OSM features into a separate PostgreSQL schema after confirming PostGIS support. Keep OSM type, ID, tags, snapshot date and geometry. Deduplicate point and polygon representations. Use indexed [ST_DWithin](https://postgis.net/docs/ST_DWithin.html) for radius searches and measure to the nearest edge for lines and polygons. Distinguish straight-line from walking distance. Validate samples against project entrances and local knowledge before adding filters.
3. Pilot a [Protomaps regional extract](https://docs.protomaps.com/basemaps/downloads) covering Gujarat plus a buffer. Host versioned PMTiles, styles, fonts and sprites. Serve via HTTP Range with CORS and caching from [object storage](https://docs.protomaps.com/pmtiles/cloud-storage) or a server you operate. Render via [MapLibre GL JS](https://docs.protomaps.com/pmtiles/maplibre). Test Gujarati labels, mobile memory, project polygons, clustering, fullscreen, price layers and zoom boundaries. Measure archive size and read requests before estimating costs. Keep Google Maps optional for satellite imagery.
4. Consider [Martin](https://maplibre.org/martin/) only if frequently changing spatial overlays require dynamic vector tiles. No need for a full Overpass or Nominatim server initially.

Retain attribution, review ODbL obligations for derived datasets and check all third-party style and font licences. Never bulk download from the [public OSM tile server](https://operations.osmfoundation.org/policies/tiles/). [R2 pricing](https://developers.cloudflare.com/r2/pricing/) covers storage and requests separately from database and processing costs.

## Hosting with Vercel Hobby

Checked 22 December 2026. The [Vercel terms](https://vercel.com/legal/terms) restrict Hobby to personal or non-commercial use. Review eligibility before a commercial launch. Moving tiles elsewhere does not change the terms for the app.

### Phase 1 — local data processing

Keep the existing Next.js web app and Express service in bom1. Build a local importer alongside scripts/fetch-nearby.ts. The following is a proposal, not an installed command.

1. Download a dated [Geofabrik Western Zone](https://download.geofabrik.de/asia/india/western-zone.html) extract to local scratch storage and check its published checksum. Retain enough coverage across Gujarat’s border for the largest proximity query.
2. Build a local spatial index from selected amenities, preserving geometry and OSM IDs. A local PostGIS instance is one option. Keep this working data outside the production database.
3. Compute summaries for located projects. Reuse the category and radius rules in packages/api/src/rera/nearby.ts. Deduplicate, check restricted access and compare results with the existing summaries on a small sample.
4. Preserve the current JSON format. Use the server-side saveNearby path with no user ID for bulk imports. Preserve the source snapshot date separately from the import time. A new field or category may need API validation and UI changes.
5. Reject partial imports and large unexplained drops in coverage. Back up affected rows, write validated batches and check counts and database use. Disable the browser Overpass refresh path for locally maintained data once the pilot passes.
6. Start with monthly refreshes. Process new or relocated projects after RERA imports against the same local snapshot. Refreshes require a running machine, serving requests does not.

The existing project_nearby table can hold the current summaries. Check actual hosted database quotas and headroom first. For example, 26,000 rows averaging 4 KiB of JSON would represent about 102 MiB before database compression, indexes, row overhead or backups. This is a planning example.

### Phase 2 — independent basemap

1. Extract one city and a surrounding buffer from a [Protomaps build](https://docs.protomaps.com/basemaps/downloads) with the [PMTiles CLI](https://docs.protomaps.com/pmtiles/cli). Compare zoom 14 and 15 at the same bounds. Measure archive size, requests per session, zoom clarity and missing labels. The 216 MiB regional OSM source file is a different format.
2. Create a dedicated R2 Standard bucket for public assets only. Keep write credentials on the publishing machine. Connect a [custom domain](https://developers.cloudflare.com/r2/buckets/public-buckets/) for production. Use separate test and release paths. Configure [CORS](https://docs.protomaps.com/pmtiles/cloud-storage) for the app origins, GET and HEAD, Range and If-Match, and expose ETag, Content-Range and Content-Length.
3. Upload immutable dated archives, compatible styles, glyphs and sprites. Keep the previous release until verification completes. Ensure the archive is served byte-for-byte without HTTP recompression. Test a GET with Range bytes=0-126 and verify HTTP 206, Content-Range and 127 bytes. Test from the real web origin as well.
4. Add [MapLibre with PMTiles](https://docs.protomaps.com/pmtiles/maplibre) behind the existing MapCanvas provider boundary. Request the archive directly from storage. Keep the app API for RERA and saved data. Limit panning to covered bounds or provide a low-zoom overview. Test project selection, layers, saved projects, fullscreen and mobile. Preserve existing provider fallback.
5. Publish the selected archive URL via configuration. Roll back by pointing to the previous URL. Monitor R2 Class B reads, storage including old releases, request errors, database traffic and Vercel usage separately. Do not rely on CDN hits for large archives. [Cloudflare caching limits](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/) apply.

### Cost checkpoints

[Hobby](https://vercel.com/docs/plans/hobby) includes 100 GB fast data transfer, 1 million CDN requests and 4 active CPU hours. [Vercel Blob Hobby](https://vercel.com/docs/vercel-blob/usage-and-pricing) has separate allowances of 1 GB-month storage, 10 GB transfer and 10,000 simple operations. Avoid routing tiles through the Express service. [Functions](https://vercel.com/docs/functions/limitations) have limited runtime and memory.

[R2 Standard](https://developers.cloudflare.com/r2/pricing/) includes 10 GB-month storage, 1 million Class A operations and 10 million Class B operations monthly. With 100 billable reads per map session, 100,000 sessions would use the entire free read allowance. At 150,000 sessions that is 5 million excess reads, approximately $1.80, excluding storage, writes and other services. Actual requests vary with cache, zoom, panning and style assets. R2 requires a subscription and can bill overages.

## Gujarat archive measurements — 22 December 2026

Used [OSM Gujarat relation 1949080](https://www.openstreetmap.org/relation/1949080) from the Geofabrik Western Zone 2026-12-21 snapshot as a MultiPolygon. Osmium 1.16.0 used complete ways, so objects crossing the border can extend beyond it. The map archive is a separate [Protomaps build](https://maps.protomaps.com/builds) dated 2026-12-22, basemap v4.15.2. PMTiles CLI v1.31.2 extracted intersecting tiles using the state polygon, then trimmed the local archive to compare maximum zoom levels. Tiles include adjacent geography at the edges, especially at low zoom.

| Output | Bytes | Decimal MB |
|---|---:|---:|
| Gujarat OSM PBF | 67,358,229 | 67.36 |
| Vector tiles z0–13 | 43,335,672 | 43.34 |
| Vector tiles z0–14 | 79,173,378 | 79.17 |
| Vector tiles z0–15 | 148,040,548 | 148.04 |

The z0–15 archive passed pmtiles verify and addresses 200,762 tiles. SHA-256 is `c87fde2b649b99983097469d1480fdc2f1f6ad1da1ae47811bbfbc8073a28b77`. Use this version for a pilot. Keep the PBF offline. Two full map versions occupy 296.08 MB before fonts, sprites and styles. Hosting request counts and display quality remain untested.

## Running the web pilot

The standard OpenStreetMap raster provider stays the default. In development, Next.js checks for apps/web/public/gujarat-map/gujarat.pmtiles on startup. Choose **Layers → Base map → Gujarat Beta** on Search or Saved, or use the Map preference on Profile. The selection is stored on this device. Light and dark styles follow the app theme. Leaflet continues to own project overlays, markers and interactions. MapLibre draws the vector background.

Run from the repository root with the [PMTiles CLI](https://docs.protomaps.com/pmtiles/cli), Bash, curl, tar and sha256sum available. Use either preparation command.

```sh
bash scripts/prepare-gujarat-map.sh /path/to/gujarat.pmtiles
PROTOMAPS_BUILD=20261222 bash scripts/prepare-gujarat-map.sh /path/to/gujarat-boundary.geojson
```

The second option needs an available [daily build](https://maps.protomaps.com/builds) compatible with the style. Replace the example date when it expires. Keep the GeoJSON polygon in longitude/latitude order. The script verifies the archive and downloads a pinned [Protomaps assets](https://github.com/protomaps/basemaps-assets) snapshot with font licensing information. Keep the [sprite licence](https://github.com/tangrams/icons/blob/master/LICENSE.md) with redistributed assets.

After starting the dev server, run the check below. It checks byte ranges, metadata, city tiles, fonts and sprites. Visual rendering and interactions need separate browser checks.

Before running the full check, build the additional layers from the repository root with uv, Tippecanoe and the PMTiles CLI on PATH.

```sh
bash scripts/build-gujarat-details.sh /path/to/gujarat.osm.pbf /path/to/gujarat-boundary.geojson
bash scripts/build-gujarat-streets.sh /path/to/gujarat.osm.pbf /path/to/gujarat-boundary.geojson
```

The local build uses the 21 December 2026 Geofabrik Western Zone OpenStreetMap extract clipped to Gujarat with complete ways and a GeoJSON polygon from OSM relation 1949080. Keep OpenStreetMap attribution and ODbL licensing with redistributed data.

Publish `details.pmtiles` and the optional city overview `streets.pmtiles` beside `gujarat.pmtiles` in the same versioned directory. The base and details occupy 189.91 MB before fonts and sprites. The base map can load independently if the extra archive is absent. The full check expects both files.

The detail archive contains 36,971 points of interest, 4,042 place labels, 340 boundaries and 337 boundary labels. It also includes 73,599 paths and power lines and 236,570 towers and poles. The 5,257 hospital records count mapped features, which can include multiple records for a facility. Selected tags such as opening hours, addresses and charging sockets depend on mapper coverage. Charging data describes equipment and does not indicate live availability.

Run the map check with the local server running.

```sh
node apps/web/scripts/check-gujarat-map.mjs
```

For production, upload the prepared directory contents to a public, versioned storage prefix with Range and CORS enabled. Set NEXT_PUBLIC_GUJARAT_MAP_URL to that directory URL before building the web app. Do not include a query string, credentials or the archive filename. Check the deployed asset URL with the same script and a URL argument. Leave the variable unset to disable the pilot. Local files are excluded from Git and Vercel CLI uploads. Never upload the raw PBF, secrets or project data to this bucket.
