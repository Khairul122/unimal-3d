# Melukis permukaan tanah kampus (rumput, jalan, lapangan) dari assets/scene.json ke satu tekstur untuk Blender.
#   python scripts/paint-ground.py                    (Bukit Indah)
#   KAMPUS=reuleut python scripts/paint-ground.py     (assets/scene-reuleut.json ke assets/tanah-reuleut.png)
import json, math, os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VARIAN = "-reuleut" if os.environ.get("KAMPUS") == "reuleut" else ""
S = json.load(open(f"{ROOT}/assets/scene{VARIAN}.json", encoding="utf8"))
PX = 6  # piksel per meter
g = S["grid"]
W, H = int((g["nx"] - 1) * g["cell"] * PX), int((g["nz"] - 1) * g["cell"] * PX)
img = Image.new("RGB", (W, H), "#93b36a")
d = ImageDraw.Draw(img)
at = lambda p: ((p[0] - g["x0"]) * PX, (p[1] - g["z0"]) * PX)
poly = lambda pts, fill: d.polygon([at(p) for p in pts], fill=fill)


def road(r, extra, color):
    w = r["width"] + extra
    pts = [at(p) for p in r["pts"]]
    d.line(pts, fill=color, width=round(w * PX), joint="curve")
    for x, y in pts:
        d.ellipse([x - w * PX / 2, y - w * PX / 2, x + w * PX / 2, y + w * PX / 2], fill=color)


def dashes(r):
    """Garis putus-putus di tengah jalan utama."""
    left, on = 0.0, True
    for (ax, az), (bx, bz) in zip(r["pts"], r["pts"][1:]):
        n, t = math.hypot(bx - ax, bz - az), 0.0
        while t < n:
            step = min(n - t, (2.4 if on else 3.6) - left)
            if on:
                p = [(ax + (bx - ax) * k / n, az + (bz - az) * k / n) for k in (t, t + step)]
                d.line([at(q) for q in p], fill="#e9e6dc", width=2)
            t, left = t + step, left + step
            if left >= (2.4 if on else 3.6) - 1e-6:
                on, left = not on, 0.0


def kerb(r):
    """Kanstin bercat kuning-hitam di kedua sisi jalan utama, seperti di foto udara."""
    o = r["width"] / 2 + 0.2
    for s in (-o, o):
        run = 0.0
        for (ax, az), (bx, bz) in zip(r["pts"], r["pts"][1:]):
            n = math.hypot(bx - ax, bz - az)
            if n < 1e-6:
                continue
            ux, uz, t = (bx - ax) / n, (bz - az) / n, 0.0
            while t < n:
                e = min(n, t + 1 - run % 1 + 1e-6)
                p = [(ax + ux * k - uz * s, az + uz * k + ux * s) for k in (t, e)]
                d.line([at(q) for q in p], fill="#e3b62d" if int(run) % 2 else "#33322f", width=3)
                run, t = run + e - t, e


COLORS = {"grass": "#88ab5e", "pitch": "#5f9e45", "parking": "#a9a59c", "pool": "#5aa9c9", "lapangan": "#7c9f52", "plaza": "#d6d0c3"}
for a in S["areas"]:
    if a["kind"] == "grass":
        poly(a["pts"], COLORS["grass"])
for r in S["roads"]:
    road(r, 1.6, "#cdc8ba")
for r in S["roads"]:
    if r["width"] >= 6:
        kerb(r)
for r in S["roads"]:
    road(r, 0, "#6f6f6d")
for r in S["roads"]:
    if r["width"] >= 6:
        dashes(r)
# Di Reuleut halaman beton bagian dari model (`halaman` di gedung_reuleut.py); pulau rumputnya harus tetap rumput.
if VARIAN:
    del COLORS["parking"], COLORS["plaza"]
for a in S["areas"]:
    if a["kind"] in COLORS and a["kind"] != "grass":
        poly(a["pts"], COLORS[a["kind"]])
for l in S["locations"]:
    for b in l["blocks"]:
        if b["style"] in COLORS:
            poly(b["pts"], COLORS[b["style"]])
img = img.filter(ImageFilter.GaussianBlur(0.7))  # tepi yang digambar tanpa anti-alias dihaluskan sekali
img.save(f"{ROOT}/assets/tanah{VARIAN}.png")
print(img.size, sorted({r["width"] for r in S["roads"]}))
