"""Ambil ketinggian tanah (SRTM 30 m) di sekitar satu kampus, tulis ke data/elevation.ts atau data/elevation-reuleut.ts.

    python scripts/import-elevation.py bukit-indah
    python scripts/import-elevation.py reuleut

Sumber: OpenTopoData (api.opentopodata.org), dataset srtm30m. Batas layanan publik: 100 titik per
permintaan, 1 permintaan per detik. SRTM mengukur permukaan, termasuk tajuk pohon, jadi datanya kasar;
penghalusan dilakukan di lib/terrain.ts.
"""

import http.client
import json
import math
import sys
import time
import urllib.request
from pathlib import Path

from kampus import KAMPUS, KX, KZ, LAT0, LON0

K = KAMPUS[sys.argv[1]]
REGION = K["region"]
MARGIN = 150  # m di luar area tur, menutup hutan pohon di sekelilingnya
STEP = 30  # m, sama dengan resolusi SRTM

X0, Z0 = REGION[0] - MARGIN, REGION[1] - MARGIN
COLS = math.ceil((REGION[2] + MARGIN - X0) / STEP) + 1
ROWS = math.ceil((REGION[3] + MARGIN - Z0) / STEP) + 1


def fetch(points):
    q = "|".join(f"{LAT0 - z / KZ:.6f},{LON0 + x / KX:.6f}" for x, z in points)
    req = urllib.request.Request(f"https://api.opentopodata.org/v1/srtm30m?locations={q}",
                                 headers={"User-Agent": "campus-tour-import/1.0"})
    for wait in (3, 10, 20, None):  # layanan gratis ini kadang memutus sambungan
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                return [res["elevation"] for res in json.load(r)["results"]]
        except (OSError, http.client.HTTPException) as e:
            if wait is None:
                raise
            print(f"{e!r}, dicoba lagi", flush=True)
            time.sleep(wait)


def main():
    points = [(X0 + c * STEP, Z0 + r * STEP) for r in range(ROWS) for c in range(COLS)]
    heights = []
    for i in range(0, len(points), 100):
        heights += fetch(points[i:i + 100])
        print(f"{len(heights)}/{len(points)}", flush=True)
        time.sleep(1.1)
    if any(h is None for h in heights):
        raise SystemExit("ada titik tanpa data")
    out = Path(__file__).resolve().parent.parent / "data" / f"elevation{K['akhiran']}.ts"
    out.write_text(
        "// DIHASILKAN oleh scripts/import-elevation.py. Jangan diedit manual.\n"
        "// Ketinggian SRTM 30 m (m di atas laut), baris dari utara ke selatan, kolom dari barat ke timur.\n"
        f"export const elevation = {{ x0: {X0}, z0: {Z0}, step: {STEP}, cols: {COLS}, rows: {ROWS}, h: "
        + json.dumps([round(h) for h in heights], separators=(",", ":"))
        + " };\n",
        encoding="utf-8",
    )
    print("->", out, f"{COLS}x{ROWS}, {min(heights):.0f}..{max(heights):.0f} m")


if __name__ == "__main__":
    main()
