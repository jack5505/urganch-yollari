#!/bin/sh
# Скачивает данные OpenStreetMap по Ургенчу и пересобирает data/data.json
set -e
cd "$(dirname "$0")/.."
B='41.500,60.550,41.605,60.710'
Q='[out:json][timeout:170];(way["highway"~"^(primary|secondary|tertiary|residential|unclassified|trunk|living_street|service)$"]('$B');way["building"]('$B');way["leisure"="park"]('$B');way["natural"="water"]('$B');way["waterway"="canal"]('$B');node["name"]["amenity"]('$B');node["name"]["tourism"]('$B'););out geom tags;'
mkdir -p osm
curl -s -m 200 -A "osm-game-builder/1.0" -H "Accept: application/json" --data-urlencode "data=$Q" https://overpass-api.de/api/interpreter -o osm/full.json
python3 -I tools/prep.py osm/full.json
