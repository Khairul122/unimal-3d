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


def frame(pts):
    """Persegi panjang terkecil yang memuat poligon: pusat, sumbu panjang, panjang, lebar."""
    best = None
    for (ax, az), (bx, bz) in zip(pts, pts[1:] + pts[:1]):
        n = math.hypot(bx - ax, bz - az)
        if n < 1e-6:
            continue
        ux, uz = (bx - ax) / n, (bz - az) / n
        us, vs = [x * ux + z * uz for x, z in pts], [-x * uz + z * ux for x, z in pts]
        L, B = max(us) - min(us), max(vs) - min(vs)
        if best is None or L * B < best[-1]:
            mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
            best = [mu * ux - mv * uz, mu * uz + mv * ux, ux, uz, L, B, L * B]
    cx, cz, ux, uz, L, B, _ = best
    return (cx, cz, ux, uz, L, B) if L >= B else (cx, cz, -uz, ux, B, L)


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


def lines(pts, football):
    """Marka lapangan putih, diskalakan ke kerangka poligonnya. Petak yang hampir persegi memuat dua lapangan."""
    f = frame(pts)
    if football or f[5] < 28:
        return court(*f, football)
    cx, cz, ux, uz, L, B = f
    for s in (-B / 4, B / 4):
        court(cx - s * uz, cz + s * ux, ux, uz, L, B / 2, football)


def court(cx, cz, ux, uz, L, B, football):
    a, b = L / 2 - (4 if football else 2), B / 2 - (4 if football else 1.5)
    P = lambda u, v: at((cx + u * ux - v * uz, cz + u * uz + v * ux))
    draw = lambda q: d.line([P(*p) for p in q], fill="#f4f4ee", width=3 if football else 2)
    draw([(-a, -b), (a, -b), (a, b), (-a, b), (-a, -b)])
    draw([(0, -b), (0, b)])
    if football:
        draw([(9 * math.cos(t / 24 * math.pi), 9 * math.sin(t / 24 * math.pi)) for t in range(49)])
        for s in (-1, 1):
            draw([(s * a, -20), (s * (a - 16), -20), (s * (a - 16), 20), (s * a, 20)])
            draw([(s * a, -9), (s * (a - 5.5), -9), (s * (a - 5.5), 9), (s * a, 9)])
    else:
        for s in (-1, 1):
            draw([(s * a * 0.5, -b), (s * a * 0.5, b)])


COLORS = {"grass": "#88ab5e", "pitch": "#5f9e45", "parking": "#a9a59c", "pool": "#5aa9c9", "lapangan": "#5f9e45", "plaza": "#d6d0c3"}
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
for a in S["areas"]:
    if a["kind"] != "grass":
        poly(a["pts"], COLORS[a["kind"]])
for l in S["locations"]:
    for b in l["blocks"]:
        if b["h"] == 0:
            poly(b["pts"], COLORS[b["style"]])
            if b["style"] == "lapangan":
                lines(b["pts"], l["id"] == "sport-center")
img = img.filter(ImageFilter.GaussianBlur(0.7))  # tepi yang digambar tanpa anti-alias dihaluskan sekali
img.save(f"{ROOT}/assets/tanah{VARIAN}.png")
print(img.size, sorted({r["width"] for r in S["roads"]}))
for l in S["locations"]:
    if l["id"] in ("sport-center", "lapangan-voli"):
        print(l["id"], [[round(v, 1) for v in frame(b["pts"])[4:]] for b in l["blocks"]])
