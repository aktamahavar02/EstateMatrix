# /// script
# requires-python = ">=3.11"
# dependencies = ["osmium==4.4.0", "shapely==2.1.2"]
# ///
"""Emit Tippecanoe GeoJSON sequences from a Gujarat complete-ways OSM extract."""
import collections
import json
import sys
from pathlib import Path

import osmium as osm
import shapely
from shapely.geometry import mapping, shape

source, region = sys.argv[1:]
geo = json.loads(Path(region).read_text())
state = shape(geo.get("geometry", geo))
shapely.prepare(state)
counts = collections.Counter()
factory = osm.geom.WKBFactory()

def emit(layer, geom, attrs, zoom):
    counts[layer] += 1
    if layer == "poi":
        counts[attrs["category"]] += 1
    print(json.dumps({
        "type": "Feature", "geometry": mapping(geom), "properties": attrs,
        "tippecanoe": {"layer": layer, "minzoom": zoom},
    }, ensure_ascii=False, separators=(",", ":")))

def label(tags):
    return tags.get("name:en") or tags.get("name") or tags.get("name:gu") or tags.get("brand", "")

# Reconstruct multipolygons, including holes, instead of drawing a bounding box.
areas = (osm.FileProcessor(source).with_locations("sparse_mem_array")
         .with_areas(osm.filter.KeyFilter("boundary", "amenity", "healthcare", "place", "leisure", "tourism", "shop"))
         .with_filter(osm.filter.EntityFilter(osm.osm.AREA))
         .with_filter(osm.filter.KeyFilter("boundary", "amenity", "healthcare", "place", "leisure", "tourism", "shop")))
relations = []
for area in areas:
    tags = dict(area.tags)
    if area.from_way() and "boundary" not in tags:
        continue
    try:
        polygon = shapely.from_wkb(factory.create_multipolygon(area))
    except (RuntimeError, shapely.errors.GEOSException):
        continue
    point = polygon.representative_point()
    if not state.covers(point):
        continue
    if "boundary" not in tags:
        relations.append(("r" + str(area.orig_id()), tags, point))
        continue
    level = tags.get("admin_level", "")
    rank = int(level) if level.isdigit() else 10
    if rank < 4:
        continue
    attrs = {"label": label(tags), "level": rank, "boundary": tags["boundary"],
             "osm": ("w" if area.from_way() else "r") + str(area.orig_id())}
    zoom = 6 if rank == 4 else 7 if rank == 5 else 9 if rank == 6 else 12
    emit("boundary", polygon.boundary, attrs, zoom)
    if attrs["label"]:
        emit("district", point, attrs, zoom)

keys = ("place", "amenity", "healthcare", "public_transport", "railway", "shop", "leisure",
        "tourism", "office", "historic", "aeroway", "sport", "craft", "power", "man_made",
        "landuse", "natural", "building", "highway", "waterway")
details = ("name", "name:gu", "name:en", "operator", "brand", "opening_hours", "access",
           "wheelchair", "fee", "capacity", "addr:street", "addr:housenumber", "addr:postcode",
           "addr:city", "building:levels", "height", "cuisine", "emergency", "religion", "ref",
           "fuel:cng", "charging_station:output", "healthcare:speciality", "website")
place_zoom = {"city": 7, "town": 9, "village": 11, "suburb": 11, "neighbourhood": 12,
              "quarter": 12, "locality": 13, "hamlet": 13}
priority = {"hospital": 11, "clinic": 13, "university": 12, "college": 13, "school": 13,
            "station": 11, "bus_station": 12, "aerodrome": 10, "park": 12, "mall": 13,
            "charging_station": 13, "pharmacy": 14, "supermarket": 14, "fuel": 14,
            "garden": 13, "playground": 14, "bank": 14, "police": 14, "place_of_worship": 14}

def point_feature(ref, tags, point):
    kind = next((k for k in keys if k in tags), "landmark")
    category = tags.get(kind, kind)
    name = label(tags)
    if kind == "highway" and category not in ("bus_stop", "motorway_junction", "services", "rest_area"):
        return
    if kind == "railway" and category not in ("station", "halt", "subway_entrance", "tram_stop"):
        return
    if kind == "power" and category not in ("substation", "plant", "generator"):
        return
    if not name and kind not in ("amenity", "healthcare", "shop", "leisure", "public_transport", "tourism") and category not in priority:
        return
    if not state.covers(point):
        return
    attrs = {k: v for k, v in tags.items() if k in details or k.startswith("socket:")}
    attrs.update(osm=ref, category=category, group=kind, label=name)
    if kind == "place":
        if name:
            emit("locality", point, attrs, place_zoom.get(category, 14))
    else:
        emit("poi", point, attrs, priority.get(category, 15))

for item in relations:
    point_feature(*item)
items = (osm.FileProcessor(source, osm.osm.NODE | osm.osm.WAY).with_locations("sparse_mem_array")
         .with_filter(osm.filter.KeyFilter("name", "name:en", "name:gu", "amenity", "healthcare",
                                          "shop", "leisure", "tourism", "public_transport", "power", "highway")))
for item in items:
    tags = dict(item.tags)
    power = tags.get("power")
    trail = tags.get("highway") in ("path", "track", "footway", "bridleway")
    if not item.is_node() and (power in ("line", "minor_line") or trail):
        if len(item.nodes) >= 2 and all(n.location.valid() for n in item.nodes):
            line = shapely.LineString([(n.lon, n.lat) for n in item.nodes])
            if state.intersects(line):
                emit("infrastructure", line.intersection(state) if not state.covers(line) else line,
                     {"kind": "trail" if trail else power}, 14 if trail else 12)
    if "highway" in tags and not any(k in tags for k in ("name", "name:en", "name:gu", "amenity", "shop", "tourism", "public_transport", "healthcare", "leisure")):
        continue
    if "boundary" in tags:
        continue
    if item.is_node():
        if not item.location.valid():
            continue
        point = shapely.Point(item.location.lon, item.location.lat)
        if power in ("tower", "pole") and state.covers(point):
            emit("supports", point, {"kind": power}, 14 if power == "tower" else 15)
    else:
        coords = [(n.lon, n.lat) for n in item.nodes if n.location.valid()]
        if len(coords) < 2:
            continue
        if len(coords) >= 4 and coords[0] == coords[-1]:
            point = shapely.Polygon(coords).representative_point()
        else:
            point = shapely.LineString(coords).interpolate(0.5, normalized=True)
    point_feature(item.type_str() + str(item.id), tags, point)
print(counts.most_common(35), file=sys.stderr)
