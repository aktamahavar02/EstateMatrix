# /// script
# dependencies = ["osmium==4.4.0", "shapely==2.1.2"]
# ///
"""City overview geometry omitted from low zoom basemap tiles."""
import json
import sys
import osmium
import shapely
from shapely.geometry import shape

with open(sys.argv[2]) as f:
    geo = json.load(f)
state = shape(geo.get("geometry", geo))
shapely.prepare(state)
factory = osmium.geom.GeoJSONFactory()
ways = (osmium.FileProcessor(sys.argv[1]).with_locations("sparse_mem_array")
        .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
        .with_filter(osmium.filter.KeyFilter("highway", "building")))
for way in ways:
    building = "building" in way.tags and way.is_closed() and len(way.nodes) >= 4
    if not building and way.tags.get("highway") not in (
        "residential", "unclassified", "tertiary", "living_street", "service"):
        continue
    if len(way.nodes) < 2 or not way.nodes[0].location.valid():
        continue
    if not shapely.intersects_xy(state, way.nodes[0].lon, way.nodes[0].lat):
        continue
    try:
        geom = factory.create_linestring(way)
    except RuntimeError:
        continue
    if building:
        geom = '{"type":"Polygon","coordinates":[' + geom.split('"coordinates":',1)[1][:-1] + ']}'
    layer = "blocks" if building else "streets"
    print('{"type":"Feature","tippecanoe":{"layer":"' + layer + '"},"properties":{},"geometry":' + geom + '}')
