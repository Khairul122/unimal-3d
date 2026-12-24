# Menjiplak public/images/lambang-unimal.png menjadi garis tepi per warna untuk lambang timbul di gedung (scripts/gedung.py).
#   python scripts/lambang.py        (butuh numpy, Pillow, scikit-image; sekali saja, atau saat berkas lambang diganti)
# Hasil: assets/lambang.json, tinggi lambang = 1, pusat di (0, 0), sumbu y ke atas. Tiap bidang = [tepi luar, lubang, ...].
import json, os

import numpy as np
from PIL import Image
from skimage import filters, measure

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = 8  # diperbesar dulu: tepi halus di PNG kecil masih menyimpan letak garis di bawah satu piksel
PAD = 2 * K

im = Image.open(f"{ROOT}/public/images/lambang-unimal.png").convert("RGBA")
im = im.convert("RGBa").resize((im.width * K, im.height * K), Image.BICUBIC)  # alfa dikalikan dulu supaya tepi tidak menggelap
a = np.pad(np.asarray(im, float) / 255, ((PAD, PAD), (PAD, PAD), (0, 0)))
r, g, b, alpha = np.moveaxis(a, 2, 0)
full = np.maximum(alpha, 1e-3)
dark = (np.maximum(r, g) / full < 0.45) & (alpha > 0.5)  # angka 1969 di badan lampu
green = (g > r * 1.25) & ~dark
gold = alpha * ~green
gold[PAD + 20 * K : PAD + 21 * K, PAD + 40 * K : PAD + 64 * K] = 0  # potong rantai lampu dari kelopak: di monumen kelopaknya putih
masks = {"hijau": alpha * green, "emas": gold, "gelap": dark * 1.0}  # badan lampu utuh, angkanya di depannya

area = lambda p: float(np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]) / 2)
inside = lambda p, q: measure.points_in_poly(p[:1], q)[0]
H, W = alpha.shape
rows, cols = np.where(alpha > 0.5)
cy, cx, size = (rows.min() + rows.max()) / 2, (cols.min() + cols.max()) / 2, rows.max() - rows.min()

out = {}
for name, m in masks.items():
    loops = [measure.approximate_polygon(c, 0.12 * K) for c in measure.find_contours(filters.gaussian(m, 0.35 * K), 0.5)]
    loops = [p for p in loops if len(p) > 3 and abs(area(p)) > (1.2 * K) ** 2]
    sign = np.sign(area(max(loops, key=lambda p: abs(area(p)))))
    outer = [p for p in loops if np.sign(area(p)) == sign]
    holes = [p for p in loops if np.sign(area(p)) != sign]
    pts = lambda p: [[round((x - cx) / size, 4), round((cy - y) / size, 4)] for y, x in p[:-1]]
    out[name] = [[pts(o), *(pts(h) for h in holes if inside(h, o))] for o in outer]
    assert out[name], f"bagian {name} tidak ditemukan"
out["kelopak"], out["lampu"] = ([s for s in out["emas"] if (max(x for x, _ in s[0]) > 0.3) == big] for big in (True, False))
del out["emas"]
assert out["kelopak"] and out["lampu"], "kelopak dan lampu tidak terpisah"
json.dump(out, open(f"{ROOT}/assets/lambang.json", "w"))
print({k: [len(v), sum(len(p) for s in v for p in s)] for k, v in out.items()})
