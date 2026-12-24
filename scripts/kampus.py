"""Titik nol, skala, dan area kedua kampus; dipakai import-osm.py dan import-elevation.py."""

import math

# Titik (0, 0) = pusat poligon Kampus Bukit Indah di OSM (way 365357853). Jangan diubah: semua koordinat di data/ dan
# lib/geo.ts bergantung padanya. Kampus Reuleut memakai titik nol yang sama, jadi letaknya ±9 km di barat (x sekitar -8900).
LAT0, LON0 = 5.204444, 97.063995
KX = 111320 * math.cos(math.radians(LAT0))
KZ = 110574

# region = area tur dalam meter (x timur, z selatan), sama dengan `bounds` di data/campus.ts. bbox untuk Overpass.
# skip = bangunan yang masih ada di OSM tetapi sudah dibongkar menurut citra satelit 2026.
KAMPUS = {
    "bukit-indah": dict(akhiran="", region=(-420, -360, 340, 540), bbox="5.1950,97.0560,5.2125,97.0735", skip=()),
    "reuleut": dict(akhiran="-reuleut", region=(-9510, -3400, -8180, -2770), bbox="5.2230,96.9720,5.2420,96.9960", skip=(319142609,)),
}
