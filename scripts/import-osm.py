"""Ambil gedung, jalan, dan area satu kampus dari OpenStreetMap, tulis ke data/osm.ts atau data/osm-reuleut.ts.

    python scripts/import-osm.py bukit-indah          # unduh dari Overpass API
    python scripts/import-osm.py reuleut dump.json    # pakai hasil Overpass yang sudah diunduh

Data © OpenStreetMap contributors, lisensi ODbL (atribusi wajib ditampilkan di situs).
"""

import json
import sys
import urllib.parse
import urllib.request
from pathlib import Path

from kampus import KAMPUS, KX, KZ, LAT0, LON0

ROAD_WIDTH = {"trunk": 10, "primary": 9, "secondary": 8, "tertiary": 7, "residential": 6, "unclassified": 6,
              "service": 4, "pedestrian": 4, "footway": 2, "path": 1.5}
AREA_KIND = {("leisure", "pitch"): "pitch", ("leisure", "swimming_pool"): "pool", ("landuse", "grass"): "grass",
             ("leisure", "park"): "grass", ("amenity", "parking"): "parking"}

QUERY = '[out:json][timeout:90][bbox:%s];(way["building"];way["highway"];way["leisure"];way["landuse"="grass"];way["amenity"="parking"];);out geom tags;'

TYPES = """export type Pt = [number, number];
export type OsmBuilding = { id: number; pts: Pt[]; levels?: number };
export type OsmRoad = { name?: string; width: number; pts: Pt[] };
export type OsmArea = { id: number; kind: "pitch" | "pool" | "grass" | "parking"; pts: Pt[] };

"""


def load(bbox, path=None):
    if path:
        return json.loads(Path(path).read_text(encoding="utf-8"))
    body = urllib.parse.urlencode({"data": QUERY % bbox}).encode()
    req = urllib.request.Request("https://overpass-api.de/api/interpreter", body, {"User-Agent": "campus-tour-import/1.0"})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r)


def local(p):
    return (round((p["lon"] - LON0) * KX, 1), round(-(p["lat"] - LAT0) * KZ, 1))


def runs(pts, near):
    """Potong polyline jalan: buang titik yang `near`-nya salah, pertahankan ruas yang menyeberang batas."""
    keep = [near[i] or (i > 0 and near[i - 1]) or (i + 1 < len(pts) and near[i + 1]) for i in range(len(pts))]
    out, cur = [], []
    for p, k in zip(pts, keep):
        if k:
            cur.append(p)
        elif cur:
            out.append(cur)
            cur = []
    return [r for r in out + [cur] if len(r) > 1]


def main():
    k = KAMPUS[sys.argv[1]]
    x0, z0, x1, z1 = k["region"]
    in_region = lambda x, z, margin=0: x0 - margin <= x <= x1 + margin and z0 - margin <= z <= z1 + margin
    elements = load(k["bbox"], *sys.argv[2:3])["elements"]
    buildings, roads, areas = [], [], []
    for e in elements:
        if e["type"] != "way" or "geometry" not in e or e["id"] in k["skip"]:
            continue
        t = e.get("tags", {})
        pts = [local(p) for p in e["geometry"]]
        closed = len(pts) > 3 and pts[0] == pts[-1]
        if closed:
            pts = pts[:-1]
        cx = sum(p[0] for p in pts) / len(pts)
        cz = sum(p[1] for p in pts) / len(pts)
        if "building" in t and closed and in_region(cx, cz):
            b = {"id": e["id"], "pts": pts}
            if t.get("building:levels", "").isdigit():
                b["levels"] = int(t["building:levels"])
            buildings.append(b)
        elif t.get("highway") in ROAD_WIDTH and any(in_region(*p) for p in pts):
            line = pts + ([pts[0]] if closed else [])
            for run in runs(line, [in_region(*p, 150) for p in line]):
                # Jalan utama kampus ditandai `service`; yang searah dan bernama adalah separuh jalan kembar, dua lajur.
                main_road = t["highway"] == "service" and (t.get("junction") or (t.get("oneway") == "yes" and t.get("name")))
                r = {"width": 6 if main_road else ROAD_WIDTH[t["highway"]], "pts": run}
                if t.get("name"):
                    r["name"] = t["name"]
                roads.append(r)
        elif closed and in_region(cx, cz):
            kind = next((v for (k, val), v in AREA_KIND.items() if t.get(k) == val), None)
            if kind:
                areas.append({"id": e["id"], "kind": kind, "pts": pts})

    buildings.sort(key=lambda b: b["id"])
    out = Path(__file__).resolve().parent.parent / "data" / f"osm{k['akhiran']}.ts"
    dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(",", ":"))
    out.write_text(
        "// Dihasilkan oleh scripts/import-osm.py. Jangan diedit manual; jalankan ulang skripnya.\n"
        "// Sumber: © OpenStreetMap contributors, lisensi ODbL. Koordinat dalam meter dari pusat Kampus Bukit Indah.\n\n"
        + ('import type { OsmArea, OsmBuilding, OsmRoad } from "./osm.ts";\n\n' if k["akhiran"] else TYPES)
        + f"export const osmBuildings: OsmBuilding[] = {dump(buildings)};\n\n"
        f"export const osmRoads: OsmRoad[] = {dump(roads)};\n\n"
        f"export const osmAreas: OsmArea[] = {dump(areas)};\n",
        encoding="utf-8",
    )
    print(f"{len(buildings)} gedung, {len(roads)} jalan, {len(areas)} area -> {out}")


if __name__ == "__main__":
    main()
