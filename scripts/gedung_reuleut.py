# Gedung Kampus Reuleut, digambar dengan alat yang sama dengan Bukit Indah (gedung.py). Bentuk dan warnanya mengikuti foto
# udara di public/images/kampus, video profil universitas dan video keliling kampus di YouTube, foto di Google Maps, dan
# citra satelit. Yang belum ada fotonya ditandai "perkiraan" di keterangan fungsinya.
#
# Semua fungsi memutar denah supaya muka gedung selalu di +v dan kanan penonton di +u.
import math

import bpy

import gedung
from gedung import SINK, WHITE, Gedung, rect

CREAM, KUNING, HITAM, EMAS = "#f4ecd4", "#dcc23e", "#3a3633", "#c99a1c"
# Separuh lengkung: (jarak dari tepi, tinggi). OGE di rektorat, RUNCING di gedung kuliah lama, BULAT di Gedung B Pertanian.
OGE = [(0, 0), (0.015, 0.16), (0.06, 0.33), (0.14, 0.48), (0.24, 0.58), (0.33, 0.66), (0.41, 0.76), (0.46, 0.87), (0.5, 1)]
RUNCING = [(0, 0), (0.02, 0.24), (0.08, 0.46), (0.17, 0.64), (0.29, 0.79), (0.41, 0.9), (0.5, 1)]
BULAT = [(0.5 - math.cos(math.pi * k / 12) / 2, math.sin(math.pi * k / 12)) for k in range(7)]
tanah = None  # tinggi tanah (x, z); diisi render-maket.py untuk benda yang mengikuti lereng
kisi = None  # (x0, z0, sel) kisi mesh tanah, juga dari render-maket.py


class Sisi:
    """Satu sisi dinding a ke b: t = jarak dari a, k = jarak ke luar dinding, h = tinggi."""

    def __init__(self, g, a, b, out):
        self.g, self.a, self.b, self.out, self.n = g, a, b, out, math.dist(a, b)
        self.d = ((b[0] - a[0]) / self.n, (b[1] - a[1]) / self.n)

    def p(self, t, k=0.0):
        return (self.a[0] + self.d[0] * t + self.out[0] * k, self.a[1] + self.d[1] * t + self.out[1] * k)

    def kotak(self, t0, t1, k0, k1, h0, h1, color=WHITE, mat="t-plester", top=None):
        q, g = [self.p(t0, k0), self.p(t1, k0), self.p(t1, k1), self.p(t0, k1)], self.g
        for a, b, out, _ in g.edges(q):
            if k0 or out[0] * self.out[0] + out[1] * self.out[1] > -0.5:  # punggung yang menempel ke dinding tidak digambar
                g.wall(a, b, h0, h1, mat, color, out)
        g.quad([(*p, h1) for p in q], top or mat, color, (0, 0, 1))
        if h0 > -SINK:
            g.quad([(*p, h0) for p in q], mat, color, (0, 0, -1))

    def bidang(self, t0, t1, h0, h1, k, mat="t-plester", color=WHITE):
        self.g.wall(self.p(t0), self.p(t1), h0, h1, mat, color, self.out, k)

    def bukaan(self, t, w, h0, h1, cell="teknik", **o):
        self.g.opening(self.a, self.b, self.out, t, w, h0, h1, cell, **o)

    def muka(self, pts, mat, color, k, s=1):
        self.g.quad([(*self.p(t, k), h) for t, h in pts], mat, color, (self.out[0] * s, self.out[1] * s, 0))

    def pita(self, garis, color, lebar, k, dasar):
        """Lis selebar `lebar` di tepi luar garis lengkung; kedua ujungnya turun sampai `dasar`."""
        luar = Gedung.grown(garis, lebar)
        garis, luar = list(garis), list(luar)
        for i, s in ((0, -1), (-1, 1)):
            garis[i], luar[i] = (garis[i][0], dasar), (garis[i][0] + s * lebar, dasar)
        for i in range(len(garis) - 1):
            self.muka([garis[i], garis[i + 1], luar[i + 1], luar[i]], "t-plester", color, k)

    def lengkung(self, t, w, h0, h1, rise, color=WHITE, mat="t-plester", k=0.1, lis=None, lebar=0.2, dasar=None, profil=OGE):
        """Bidang berujung lengkung menurut `profil`; `lis` = warna bingkainya."""
        kiri = [(t + x * w, h1 - rise + y * rise) for x, y in profil]
        garis = [(t, h0), *kiri, *[(2 * t + w - x, y) for x, y in kiri[-2::-1]], (t + w, h0)]
        self.muka(garis, mat, color, k)
        if lis:
            self.pita(garis, lis, lebar, k + 0.06, h0 if dasar is None else dasar)

    def gapit(self, t, w, hs, h1, rise, color, k, lis=None, lebar=0.16):
        """Dinding di atas bukaan lengkung yang tembus: dari kaki lengkung `hs` sampai `h1`, terlihat dari dua sisi."""
        kiri = [(t + x * w, hs + y * rise) for x, y in OGE]
        busur = [*kiri, *[(2 * t + w - x, y) for x, y in kiri[-2::-1]]]
        self.muka([(t, h1), *busur, (t + w, h1)], "t-plester", color, k)
        self.muka([(t, h1), *busur, (t + w, h1)], "t-plester", color, k - 0.05, -1)
        if lis:
            self.pita(busur, lis, lebar, k + 0.06, hs)


# ---------- Bagian yang dipakai beberapa gedung ----------
def badan(g, pts, h, color, rows, cell="teknik", w=2.2, step=3.4, plinth="#8f8f8a", **o):
    """Badan gedung dengan jendela berjarak rata di semua sisinya."""
    g.base(pts, h, color, plinth=plinth)
    for a, b, out, _ in g.edges(pts):
        g.windows(a, b, out, rows, cell, w, step, **o)


def putar(g, u, v, h, profil, color, seg=14, mat="t-plester"):
    """Benda putar dari profil (jari-jari, tinggi) yang naik."""
    c = [(math.cos(2 * math.pi * k / seg), math.sin(2 * math.pi * k / seg)) for k in range(seg + 1)]
    for (r0, h0), (r1, h1) in zip(profil, profil[1:]):
        for (x0, y0), (x1, y1) in zip(c, c[1:]):
            q = [(u + r0 * x0, v + r0 * y0, h + h0), (u + r0 * x1, v + r0 * y1, h + h0), (u + r1 * x1, v + r1 * y1, h + h1), (u + r1 * x0, v + r1 * y0, h + h1)]
            q = q[:2] + q[2:3] if r1 < 1e-6 else q[2:] + q[:1] if r0 < 1e-6 else q
            g.quad(q, mat, color, ((h1 - h0) * (x0 + x1) / 2, (h1 - h0) * (y0 + y1) / 2, r0 - r1))


def kubah(g, u, v, h, r, seg=14):
    """Kubah emas bercincin hijau dengan bulan sabit."""
    s = lambda *p: [(a * r, b * r) for a, b in p]
    putar(g, u, v, h, s((0.98, 0), (1.0, 0.18)), "#4c8546", seg)
    putar(g, u, v, h, s((1.02, 0.18), (1.06, 0.42), (1.0, 0.72), (0.84, 1.0), (0.58, 1.24), (0.28, 1.4), (0.09, 1.5)), "#c3a13c", seg)
    putar(g, u, v, h, s((0.09, 1.5), (0.13, 1.58), (0.05, 1.66), (0.04, 1.86), (0, 1.88)), "#4c7a38", 6)
    R, c = 0.2, [math.radians(125 + 290 * k / 9) for k in range(10)]
    luar = [(math.cos(a) * R * r, (math.sin(a) * R + 2.04) * r) for a in c]
    dalam = [(math.cos(a) * R * 0.74 * r, (math.sin(a) * R * 0.74 + 2.09) * r) for a in c[::-1]]
    g.panel(luar + dalam, u, v, h, (0, 1), "#4c7a38", 0.05 * r, back=True)


def lereng(g, bawah, h0, atas, h1, mat, color):
    """Bidang miring dari denah `bawah` di h0 ke denah `atas` di h1, dengan jumlah sudut yang sama."""
    for (a, b, out, _), (c, d) in zip(g.edges(bawah), zip(atas, atas[1:] + atas[:1])):
        lebar = math.dist(a, c) * (1 if gedung.area(atas) < gedung.area(bawah) else -1)
        q = [(*a, h0), (*b, h0), (*d, h1)] + ([(*c, h1)] if math.dist(c, d) > 1e-4 else [])
        g.quad(q, mat, color, (out[0] * (h1 - h0), out[1] * (h1 - h0), lebar))


def limas(g, u0, u1, v0, v1, h0, h1, color, mat="t-genteng", inset=None, tepi=WHITE):
    """Atap limas; `inset` memotong puncaknya supaya ada tempat untuk kubah."""
    m = inset or min(u1 - u0, v1 - v0) / 2
    lereng(g, rect(u0, u1, v0, v1), h0, rect(u0 + m, u1 - m, v0 + m, v1 - m), h1, mat, color)
    g.solid(rect(u0, u1, v0, v1), h0 - 0.22, h0 - 0.01, color=tepi, under=True)


def tangga(g, u0, u1, v, n, h, run=0.4, color="#d8d4c8"):
    """Anak tangga menurun ke arah +v; anak tangga teratas setinggi h dan mulai di v."""
    for k in range(n):
        g.box(u0, u1, v, v + run * (n - k), -SINK, h * (k + 1) / n, "t-beton", color)


def setinggi_tanah(g, p, h=0.0):
    """Titik (u, v) di ketinggian h di atas tanah."""
    x, y, _ = g.at(*p, 0)
    return (*p, tanah(x, -y) - g.y + h)


def selimut(g, pts, color="#cdc1aa", mat="t-lantai", h=0.07):
    """Lantai yang menempel di tanah: denah cembung dipotong menurut segitiga mesh tanah, jadi rumput tidak pernah menembusnya."""
    (x0, z0, c), (w, t) = kisi, gedung.TILE[mat[2:]]
    lantai = lambda q: g.quad([setinggi_tanah(g, p, h) for p in q], mat, color, (0, 0, 1), [(u / w, v / t) for u, v in q])
    dunia = [g.at(*p, 0) for p in pts]
    I, J = (range(math.floor((min(k) - o) / c), math.floor((max(k) - o) / c) + 1) for k, o in (([p[0] for p in dunia], x0), ([-p[1] for p in dunia], z0)))
    tinggi = [tanah(x0 + i * c, z0 + j * c) for i in (*I, I[-1] + 1) for j in (*J, J[-1] + 1)]
    if max(tinggi) - min(tinggi) < 0.01:  # teras datar: cukup satu bidang
        return lantai(pts)
    for i in I:
        for j in J:
            P, Q, R, T = (g.local((x0 + (i + a) * c, z0 + (j + b) * c)) for a, b in ((0, 0), (1, 0), (0, 1), (1, 1)))
            for q in (gedung.clip(pts, [P, Q, R]), gedung.clip(pts, [Q, T, R])):
                if len(q) > 2 and gedung.area(q) > 1e-3:
                    lantai(q)


def jalan_setapak(g, u0, u1, v0, v1, color="#e6e2d8", mat="t-beton"):
    """Bidang tipis yang mengikuti lereng tanah."""
    selimut(g, rect(u0, u1, v0, v1), color, mat)


def rebah(g, teks, u, v, h, size, color):
    """Tulisan rebah di bidang miring: kaki huruf di v, `h(v)` tinggi bidangnya, terbaca dari arah +v."""
    curve = bpy.data.curves.new("huruf", "FONT")
    curve.body, curve.size, curve.align_x, curve.resolution_u, curve.offset = teks, size, "CENTER", 2, 0.02 * size
    o = bpy.data.objects.new("huruf", curve)
    me = bpy.data.meshes.new_from_object(o)
    for f in me.polygons:
        q = [me.vertices[i].co for i in f.vertices]
        g.quad([(u + p.x, v - p.y, h(v - p.y) + 0.06) for p in q], "t-plester", color, (0, 0, 1))
    bpy.data.objects.remove(o)
    bpy.data.curves.remove(curve)
    bpy.data.meshes.remove(me)


def papan(g, baris, u, v, w, h0, h1, color="#eef0ee", tinta="#2f3a36"):
    """Papan nama berdiri di atas dua tiang di halaman muka (+v)."""
    for s in (-1, 1):
        g.box(u + s * w / 2 - 0.05, u + s * w / 2 + 0.05, v - 0.05, v + 0.05, -SINK, h1, color="#c9cdcf")
    g.box(u - w / 2 + 0.05, u + w / 2 - 0.05, v - 0.03, v + 0.03, h0, h1, color=color)
    tulisan(g, baris, u, v + 0.03, h1 - baris[0][1] * 1.6, color=tinta)


def menara(g, u, v, r, h, sisi, kubah_r):
    """Menara sudut krem: lengkung kerawang berlis kuning di tiap `sisi` yang terlihat, lalu kubah emas."""
    g.box(u - r, u + r, v - r, v + r, -SINK, h, color=CREAM)
    g.box(u - r - 0.25, u + r + 0.25, v - r - 0.25, v + r + 0.25, h, h + 0.5, color=WHITE, top="t-beton", top_color="#e4e0d2")
    for out in sisi:
        d = (-out[1], out[0])
        s = Sisi(g, (u + (out[0] - d[0]) * r, v + (out[1] - d[1]) * r), (u + (out[0] + d[0]) * r, v + (out[1] + d[1]) * r), out)
        w = r * 0.8
        s.lengkung(r - w / 2, w, 0.7, h - 1.0, w * 0.75, "#ffffff", "t-kisi", 0.06, KUNING, 0.24)
        for t in (1, 2):  # sela di antara tiga panel kerawang
            y = 0.7 + (h - 2.4) * t / 3
            s.bidang(r - w / 2, r + w / 2, y - 0.12, y + 0.12, 0.11, color=CREAM)
    kubah(g, u, v, h + 0.5, kubah_r)


def gapura(g, v0, v1, v2, h, lebar=7.0):
    """Menara tengah berkubah besar (v0..v1) dan serambi kendaraan beratap limas di mukanya (v1..v2)."""
    u = lebar
    g.box(-u, u, v0, v1, -SINK, h, color=CREAM)
    g.ring(rect(-u, u, v0, v1), 0.45, h - 0.1, h + 0.7, color=CREAM)
    muka = Sisi(g, (-u, v1), (u, v1), (0, 1))
    for t in (0.5, 2 * u - 1.5):
        muka.bidang(t, t + 1.0, 0.6, h - 2.4, 0.06, "t-kisi", "#eceeee")
    muka.bidang(0.5, 2 * u - 0.5, h - 2.4, h - 0.5, 0.06, "t-kisi", "#dfe6ea")
    m, r = (v0 + v1) / 2, min(u, (v1 - v0) / 2)
    limas(g, -r + 1.3, r - 1.3, m - r + 1.3, m + r - 1.3, h + 0.25, h + 1.7, HITAM, inset=1.7)
    q = r - 2.55
    c = [(math.cos(math.pi * (k + 0.5) / 4) * q * 1.08, m + math.sin(math.pi * (k + 0.5) / 4) * q * 1.08) for k in range(8)]
    g.solid(c, h + 0.2, h + 2.9, color="#f7f5ec")
    kubah(g, 0, m, h + 2.9, q * 0.94, 24)
    # Serambi: pilar di keempat sudut, balok atas, muka berlengkung kuning.
    top, buka, p = h - 4.3, 4.2, 2.3
    for s in (-1, 1):
        a, b = sorted((s * 2.7, s * 5.0))
        g.box(a, b, v2 - p, v2, -SINK, buka, color=CREAM)
        g.box(a, b, v1, v1 + 0.9, -SINK, buka, color=CREAM)
    g.box(-5, 5, v1, v2, buka, top, color=CREAM)
    g.box(-5.3, 5.3, v1, v2 + 0.3, top, top + 0.55, color="#f8f4e4")
    limas(g, -4.7, 4.7, v1 + 0.1, v2 - 0.4, top + 0.8, top + 3.3, HITAM)
    s = Sisi(g, (-5, v2), (5, v2), (0, 1))
    s.lengkung(2.5, 5.0, buka + 0.15, top - 0.5, 2.3, "#ffffff", "t-kisi", 0.07, KUNING, 0.36, dasar=0.15)
    for w in (-1, 1):  # sisi samping serambi
        e = Sisi(g, (w * 5, v1), (w * 5, v2), (w, 0))
        e.lengkung(e.n / 2 - 1.1, 2.2, buka + 0.4, top - 0.6, 1.5, "#ffffff", "t-kisi", 0.07, KUNING, 0.22)


def tulisan(g, baris, u, v, h, out=(0, 1), color="#2c2a28", jarak=1.35, bold=0.02):
    """Beberapa baris huruf dari atas ke bawah: (teks, ukuran)."""
    for teks, size in baris:
        g.letters(teks, u, v, h, size, out, color, bold)
        h -= size * jarak


# ---------- Rektorat dan auditorium ----------
def serambi_rektorat(g, a, b, out, k):
    """Serambi rektorat: kolom, kerawang gantung di lantai dasar, balok balkon, jendela gelap, dan teritis seng."""
    s = Sisi(g, a, b, out)
    w = s.n / k
    s.kotak(0, s.n, 0, 1.5, 4.2, 5.1, CREAM)
    for i in range(k):
        s.bukaan(i * w + 0.45, w - 0.9, 0.9, 3.3)
        s.bukaan(i * w + 0.45, w - 0.9, 5.3, 7.5)
        s.bidang(i * w + 0.25, (i + 1) * w - 0.25, 2.5, 4.2, 1.2, "t-kisi", "#f2f3f4")
    for i in range(k + 1):
        t = min(max(i * w, 0.25), s.n - 0.25)
        s.kotak(t - 0.25, t + 0.25, 0.95, 1.5, -SINK, 4.2, CREAM)
        s.kotak(t - 0.18, t + 0.18, 1.1, 1.46, 5.1, 8.5, CREAM)
    g.slab([(*s.p(0, 1.48), 8.1), (*s.p(s.n, 1.48), 8.1), (*s.p(s.n, 2.4), 7.6), (*s.p(0, 2.4), 7.6)], "t-seng", "#8b9094", "#6f7478", "#7a7f83", 0.08)


def rektorat(M, b):
    """Dua sayap beratap gelap mengapit halaman dalam, dua belas menara kecil, menara tengah berkubah (foto udara)."""
    g = Gedung(M, b)
    g.floor(1.0)
    for s, o in ((1, 19.4), (-1, -22.4)):
        v = sorted((o - s * 14, o - s * 1.5))
        g.base(rect(-46.9, 46.9, *v), 8.5, CREAM)
        g.windows((-39, o - s * 14), (39, o - s * 14), (0, -s), [(1.0, 3.0), (5.5, 7.3)], "teknik", 3.0, 4.4)
        for u in (-1, 1):
            g.windows((u * 46.9, v[0]), (u * 46.9, v[1]), (u, 0), [(1.0, 3.0), (5.5, 7.3)], "teknik", 1.8, 4.0)
        tengah = [(-23.4, 23.4, 9)] if s < 0 else [(-23.4, -7, 3), (7, 23.4, 3)]
        for u0, u1, k in [(-44.6, -28.6, 3), *tengah, (28.6, 44.6, 3)]:
            serambi_rektorat(g, (u0, o - s * 1.5), (u1, o - s * 1.5), (0, s), k)
        g.gable(-47, 47, *sorted((o - s * 14, o)), 8.6, 4.2, 0.6, "t-genteng", HITAM, CREAM, "#e9e2cb")
        for u in (-47.2, -26, 26, 47.2):
            menara(g, u, o - s * 1.5, 2.6, 10.2, [(0, s)] + ([(math.copysign(1, u), 0)] if abs(u) > 40 else []), 1.95)
    for s in (-1, 1):  # penghubung beratap dak di timur dan barat
        pts = rect(*sorted((s * 38, s * 47)), -8.5, 5.5)
        badan(g, pts, 7.6, CREAM, [(1.0, 3.0), (5.0, 6.6)], w=1.8, step=3.2)
        g.flat_roof(pts, 7.6, 0.7, "#dedacb", CREAM)
        for v in (2.4, -5.6):
            menara(g, s * 47.8, v, 1.9, 8.6, [(s, 0)], 1.6)
    gapura(g, 4.5, 19.9, 25.0, 13.5)
    tangga(g, -2.6, 2.6, 25.4, 6, 0.3, 0.5)


def auditorium(M, b):
    """Lantai atas berselubung kerawang putih di atas arkade krem berlengkung kuning; gerbang berkubah seperti rektorat."""
    g = Gedung(M, b, 2)
    L, W = g.L / 2, g.W / 2
    f = W - 8
    luar = rect(-L + 0.9, L - 0.9, -W + 0.9, f)
    g.floor(1.0)
    inti = g.grown(luar, -3.4)
    g.base(inti, 5.2, CREAM)
    for a, c, out, _ in g.edges(inti):
        g.windows(a, c, out, [(0.14, 3.3)], "pintu", 2.6, 5.2)
    g.solid(luar, 5.0, 11.2, color="#f5f3ea", under=True)
    for a, c, out, n in g.edges(luar):
        s, k = Sisi(g, a, c, out), round(n / 5.3)
        s.bidang(0.35, n - 0.35, 5.6, 10.7, 0.1, "t-kisi", "#ffffff")
        for i in range(k):
            s.gapit(n * i / k + 0.42, n / k - 0.84, 2.7, 5.0, 1.75, CREAM, -0.3, KUNING)
        for i in range(k + 1):
            t = min(max(n * i / k, 0.42), n - 0.42)
            s.kotak(t - 0.42, t + 0.42, -0.85, -0.05, -SINK, 5.0, CREAM)
    g.hip(luar, 11.2, 5.0, 0.9, "t-genteng", HITAM, "#ece7d6")
    for s in (-1, 1):  # ceruk tandon di lereng atap timur dan barat
        kotak = rect(*sorted((s * (L - 6), s * (L - 14))), -9, 1)
        g.solid(kotak, 11.0, 14.2, color="#ece7d6", top="t-beton", top_color="#d2cdbf")
        g.ring(kotak, 0.3, 14.0, 14.8, color="#ece7d6")
        for v in (-6, -2):
            g.tank(s * (L - 10), v, 14.2, "#2f62a8")
    gapura(g, f - 6, f + 3.4, W, 12.4)
    tangga(g, -2.6, 2.6, W + 0.4, 4, 0.3, 0.5)


def masjid(M, b):
    """Masjid dua lantai: kolong bertiang, dinding kerawang krem berlengkung runcing, lis putih lebar, atap limas cokelat merah."""
    g = Gedung(M, b, 2)
    g.floor(0.5)
    a = 16.4
    atas, inti = rect(-a, a, -a, a), rect(-a + 3.4, a - 3.4, -a + 3.4, a - 3.4)
    g.base(inti, 4.6, "#f6f5f0")
    for p, q, out, _ in g.edges(inti):
        g.windows(p, q, out, [(0.14, 3.2)], "pintu", 2.4, 4.4)
    g.solid(atas, 4.4, 10.0, color="#f1e8cf", under=True)
    g.skirt(atas, 0.5, 4.3, 4.75, WHITE)
    g.skirt(atas, 0.3, 4.95, 5.25, WHITE)
    for p, q, out, n in g.edges(atas):
        s, k = Sisi(g, p, q, out), 7
        w = n / k
        for i in range(k):
            s.bidang(i * w + 0.2, (i + 1) * w - 0.2, 5.4, 9.8, 0.06, "t-kisi", "#ecd9a6")
            s.lengkung(i * w + w * 0.2, w * 0.6, 5.5, 9.4, 1.9, "#ffffff", "t-kisi", 0.12, "#3f8f5a", 0.16)
        for i in range(k + 1):
            t = min(max(i * w, 0.35), n - 0.35)
            s.kotak(t - 0.35, t + 0.35, -0.8, -0.1, -SINK, 4.4, "#fbfbf8")
            if i < k:  # bingkai portal putih dengan panel hijau dan emas di kolong
                s.gapit(i * w + 0.35, w - 0.7, 2.6, 4.4, 1.3, "#fbfbf8", -0.35, "#3f8f5a", 0.12)
    lereng(g, g.grown(atas, 0.12), 9.9, g.grown(atas, 2.2), 11.3, "t-plester", "#fbfbf8")
    g.hip(g.grown(atas, 2.2), 11.55, 6.0, 0.06, "t-genteng", "#7d4238", "#fbfbf8")
    putar(g, 0, 0, 17.4, [(0.35, 0), (0.45, 0.35), (0.12, 0.8), (0.05, 1.6), (0, 1.7)], "#d6a92c", 10)
    # Tangga dan pergola baja di muka.
    tangga(g, -5, 5, a + 0.6, 5, 0.6, 0.45, "#d9d6cd")
    for u in (-5.6, 5.6):
        for v in (a + 1.6, a + 5.4):
            g.column(u, v, 0.09, -SINK, 3.5, "#6f777c", seg=6)
    g.slab([(-6, a + 1.0, 3.75), (6, a + 1.0, 3.75), (6, a + 5.8, 3.55), (-6, a + 5.8, 3.55)], "t-seng", "#c9d2d6", "#aab2b6", "#7a8287", 0.1)


# ---------- Gedung dekanat baru ----------
def fkip(M, b):
    """FKIP (foto udara): kotak krem berkaca di atas kolom, penghubung putih berbilah kayu, sayap kanan beratap satu lereng."""
    g = Gedung(M, b)
    L, W, tan = g.L / 2, g.W / 2, "#d8b585"
    f = W - 5.4  # muka gedung; di depannya teras
    g.solid(rect(-L + 0.06, L - 0.06, -W + 0.06, W - 0.2), -SINK, 0.9, "t-beton", "#efeee9")
    tangga(g, -4.6, 7.4, W - 0.2, 5, 0.86, 0.42, "#e9e7e0")
    s = Sisi(g, (-14, W), (-4.8, W), (0, 1))
    g.slab([(-14, W - 0.1, 0.32), (-4.8, W - 0.1, 0.92), (-4.8, W + 2.2, 0.92), (-14, W + 2.2, 0.32)], "t-beton", "#efeee9", edge="#f4f3ef", thick=0.3)
    for k in (0.1, 2.2):  # susuran tanjakan
        for h in (0.55, 1.0):
            g.slab([(-14, W + k, 0.32 + h), (-4.8, W + k, 0.92 + h), (-4.8, W + k + 0.05, 0.92 + h), (-14, W + k + 0.05, 0.32 + h)], "t-plester", "#c4c9cb", "#c4c9cb", "#c4c9cb", 0.05)
    # Sayap kiri: kotak menggantung di atas teras.
    g.base(rect(-16, -4, -W + 0.6, f - 3), 5.0, "#f5f5f1", plinth=None)
    g.windows((-16, f - 3), (-4, f - 3), (0, 1), [(1.0, 3.4)], "pintu", 2.4, 3.6)
    g.windows((-16, -W + 0.6), (-16, f - 3), (-1, 0), [(1.9, 3.6)], "teknik", 2.2, 3.6)
    for u in (-21.6, -18.6, -16.8, -4.4):
        for v in (f - 0.7, f - 10, f - 20, -W + 1.4):
            g.column(u, v, 0.32, 0.9, 5.0, "#fafaf7")
    kotak = rect(-L, -4, -W, f + 1.6)
    g.solid(kotak, 5.0, 10.3, color=tan, top="t-beton", top_color="#dcd9cf", under=True)
    m = Sisi(g, (-L, f + 1.6), (-4, f + 1.6), (0, 1))
    m.bidang(5.6, 16.4, 6.0, 9.6, 0.08, "t-kaca", "#a9adae")
    m.bidang(1.9, 3.6, 6.0, 9.6, 0.08, "t-kaca", "#a9adae")
    for t0, t1 in ((5.6, 16.4), (1.9, 3.6)):  # bingkai kaca
        for a, c, h0, h1 in ((t0 - 0.12, t1 + 0.12, 9.6, 9.75), (t0 - 0.12, t1 + 0.12, 5.85, 6.0), (t0 - 0.12, t0, 6.0, 9.6), (t1, t1 + 0.12, 6.0, 9.6)):
            m.kotak(a, c, 0, 0.16, h0, h1, "#3b3a38")
    g.ring(g.grown(kotak, 0.3), 0.6, 10.0, 11.3)
    g.windows((-L, -W), (-L, f + 1.6), (-1, 0), [(6.2, 8.4)], "teknik", 2.2, 4.0)
    g.windows((-L, -W), (-4, -W), (0, -1), [(6.2, 8.4)], "teknik", 2.2, 3.6)
    g.barrel(-L + 3.0, -5.2, -W + 1.2, f, 11.2, 2.7, "v", (0.5, 0.5), "#fbfcfd")
    # Penghubung putih, halaman dalam, dan bangunan belakang dengan balkon.
    tengah, belakang = rect(-4, 9, f - 8, f - 1.2), rect(-4, 9, -W + 0.6, -W + 9)
    g.base(tengah, 9.0, "#f7f7f4", plinth=None)
    g.flat_roof(tengah, 9.0, 0.4)
    c = Sisi(g, (-4, f - 1.2), (9, f - 1.2), (0, 1))
    c.bidang(4.2, 12.4, 5.9, 8.4, 0.05, color="#7b6048")
    for i in range(17):
        c.kotak(4.3 + i * 0.49, 4.5 + i * 0.49, 0.05, 0.3, 5.9, 8.4, "#ffffff", "t-kayu")
    for h0, h1 in ((5.65, 5.9), (8.4, 8.6)):
        c.kotak(3.95, 12.65, 0, 0.4, h0, h1, "#fafaf8")
    c.bukaan(6.4, 3.4, 0.92, 3.9, "teknik")
    for t in (4.4, 10.2):
        c.bukaan(t, 1.6, 0.92, 3.4, "pintu")
    g.emblem(-2.0, f - 1.2, 7.6, 1.5, (0, 1), gold="#e07b1e")
    g.letters("FKIP", -2.0, f - 1.2, 5.75, 0.75, (0, 1), "#2c2a28", 0.02)
    g.box(-5.24, -3.94, f - 1.24, f + 0.6, 0.9, 10.0, "t-kayu", "#c9a27c")
    badan(g, belakang, 8.6, "#efe9dc", [(1.3, 3.2), (5.2, 7.2)], w=2.2, step=3.0)
    g.flat_roof(belakang, 8.6, 0.6)
    s = Sisi(g, (-4, -W + 9), (9, -W + 9), (0, 1))
    s.kotak(0, 13, 0, 1.4, 4.3, 5.3, "#f7f7f4")
    for t in (0.3, 4.3, 8.5, 12.7):
        s.kotak(t - 0.2, t + 0.2, 1.0, 1.35, -SINK, 8.6, "#f7f7f4")
    # Sayap kanan: atap satu lereng yang turun ke kanan.
    hi, lo = 12.6, 8.4
    y = lambda u: hi + (lo - hi) * (u - 9) / (L - 9)
    for v, s in ((f, 1), (-W, -1)):
        g.quad([(9, v, -SINK), (L, v, -SINK), (L, v, lo), (9, v, hi)], "t-plester", tan, (0, s, 0))
    for u, s, h in ((9, -1, hi), (L, 1, lo)):
        g.wall((u, -W), (u, f), -SINK, h, "t-plester", "#f5f5f1" if s < 0 else tan, (s, 0))
    g.slab([(8.7, -W - 0.7, y(8.7) + 0.3), (L + 0.8, -W - 0.7, y(L + 0.8) + 0.3), (L + 0.8, f + 0.9, y(L + 0.8) + 0.3), (8.7, f + 0.9, y(8.7) + 0.3)], "t-seng", "#c6cfd9", "#e4e4e0", "#a9927a", 0.3)
    r = Sisi(g, (9, f), (L, f), (0, 1))
    for t in (1.2, 2.5, 3.9, 5.3, 6.7, 8.0, 9.3):  # sirip tegak tipis
        r.kotak(t - 0.05, t + 0.05, 0, 0.12, 0.9, y(9 + t) - 0.2, "#a5835a")
    for t in (1.35, 4.05, 8.1):
        for h0 in (1.6, 5.4):
            r.bukaan(t, 1.05, h0, h0 + 1.7, "teknik")
    g.emblem(20.4, f, 7.0, 1.9, (0, 1), gold="#e07b1e")
    g.letters("FKIP", 20.4, f, 4.75, 0.95, (0, 1), "#2c2a28", 0.02)
    g.windows((L, -W), (L, f), (1, 0), [(1.6, 3.3), (5.2, 6.9)], "teknik", 1.6, 3.4)
    g.windows((9, -W), (L, -W), (0, -1), [(1.6, 3.3), (5.2, 6.9)], "teknik", 1.6, 3.2)


def kedokteran(M, b):
    """Fakultas Kedokteran (foto udara): blok bata tiga lantai berbingkai putih, kotak kaca menonjol, sayap bersirip putih."""
    g = Gedung(M, b, 1)
    L, W, atap = g.L / 2, g.W / 2, "#7f2f45"  # L = setengah lebar muka, W = setengah kedalaman
    g.floor(1.6)
    f, k = W - 1.2, 3.3
    besar, sayap = rect(k, L, -W, f), rect(-L, k, W - 13.4, f)
    g.base(besar, 11.2, "#f3f3ef")
    g.base(sayap, 7.7, "#f3f3ef")
    # Atap marun dua bagian mengapit dak bertandon.
    g.quad([(*p, 11.2) for p in besar], "t-beton", "#d8d5cb", (0, 0, 1))
    g.ring(besar, 0.5, 10.6, 11.9)
    for v0, v1 in ((2.5, f - 0.9), (-W + 0.9, -7)):
        g.box(k + 0.8, L - 0.8, v0, v1, 11.0, 11.9)
        g.gable(k + 1.2, L - 1.2, v0 + 0.4, v1 - 0.4, 11.9, 1.9, 0.35, "t-seng", atap, axis="v")
    for u in (6, 9.4):
        g.tank(u, -2, 11.2, "#2f62a8")
    g.gable(-L, k - 0.1, W - 13.4, f, 7.8, 2.5, 0.6, "t-seng", atap, "#f3f3ef")
    # Muka blok bata.
    m = Sisi(g, (k, f), (L, f), (0, 1))
    m.bidang(2.0, m.n - 1.6, 0.6, 10.4, 0.05, "t-plester", "#b9714d")
    m.kotak(m.n - 1.6, m.n, 0, 1.2, -SINK, 11.9)
    m.kotak(0, m.n - 1.6, 0, 1.2, 10.4, 11.9)
    for h0 in (1.0, 4.7, 8.0):
        for t in (11.2, 12.5):
            m.bukaan(t, 1.0, h0, h0 + 1.7, "teknik", depth=0.14)
    # Kotak menonjol berbingkai putih: kaca di kiri, papan nama di antara dua lajur kaca di kanan.
    u0, u1 = -7.6, 12.9
    n = Sisi(g, (u0, f), (u1, f), (0, 1))
    n.kotak(0, n.n, -0.005, 1.4, 3.9, 8.6)
    for t0, t1, h0, h1 in ((0, n.n, 8.1, 8.6), (0, n.n, 3.9, 4.4), (0, 0.6, 4.4, 8.1), (n.n - 0.6, n.n, 4.4, 8.1), (12.9, 13.4, 4.4, 8.1)):
        n.kotak(t0, t1, 1.4, 1.9, h0, h1)
    n.bidang(0.6, 12.9, 4.4, 8.1, 1.46, "t-kaca", "#c8b9a8")
    for t in (13.8, 18.2):
        n.bidang(t, t + 1.3, 4.6, 7.9, 1.46, "t-kaca", "#ffffff")
    c = u0 + 16.65
    g.emblem(c, f + 1.4, 6.95, 1.35, (0, 1), gold="#e07b1e", petal="#e0651e")
    tulisan(g, (("FAKULTAS", 0.42), ("KEDOKTERAN", 0.42)), c, f + 1.4, 5.55)
    for t in range(4):
        n.bukaan(1.0 + t * 3.2, 2.6, 1.0, 3.2, "teknik")
    # Sayap kiri: sirip putih tegak di depan dinding abu.
    s = Sisi(g, (-L, f), (u0, f), (0, 1))
    s.kotak(0, s.n, -0.005, 1.0, 7.0, 7.9)  # punggungnya ikut digambar: tampak di atas atap sayap
    s.kotak(0, 0.7, 0, 1.0, -SINK, 7.0)
    s.bidang(0.7, s.n, 0.6, 7.0, 0.05, color="#9ea2a3")
    for i in range(12):
        s.kotak(1.1 + i * 0.86, 1.4 + i * 0.86, 0.1, 0.55, 0.6 if i < 6 else 3.4, 7.0)
    s.bukaan(6.4, 4.6, 1.0, 3.0, "teknik")
    # Teras, tanjakan, tangga, dan kanopi kaca.
    g.box(-L + 0.05, 5.2, f, f + 2.2, -SINK, 0.62, "t-beton", "#efeee9")
    tangga(g, 5.4, 12.4, f + 1.6, 4, 0.6, 0.42, "#e4e2da")
    n.bukaan(14.6, 3.6, 0.62, 3.3, "pintu", depth=0.2)
    g.slab([(5.0, f + 1.3, 3.75), (12.8, f + 1.3, 3.75), (12.8, f + 5.4, 3.6), (5.0, f + 5.4, 3.6)], "t-kaca", "#e7efe6", "#dfe8e0", "#f3f5f1", 0.14)
    for u in (5.4, 8.9, 12.4):
        g.box(u - 0.09, u + 0.09, f + 5.0, f + 5.2, -SINK, 3.5, color="#4a4d4f")
    for h in (0.95, 1.45):  # susuran teras
        g.box(-8, 5.0, f + 2.1, f + 2.16, h, h + 0.05, color="#c4c9cb")
    for i in range(150):  # keping bata tua dan muda bergantian di bidang jingga
        t, h0 = 2.4 + (i * 37 % 97) / 97 * (m.n - 5.5), 0.7 + (i * 53 % 48) * 0.2
        if not 10.4 < t + 0.7 < 14.4:
            m.bidang(t, t + 1.3, h0, h0 + 0.19, 0.09, color=("#8f4a30", "#cf8a63", "#a35a3b")[i % 3])
    # Taman di halaman dalam: jalan setapak bersilang mengelilingi petak di tengahnya.
    taman = [g.local(p) for p in ((-412, -50.7), (-384.5, -50.7), (-384.5, -30.4), (-412, -30.4))]
    u0, u1, v0, v1 = (f(p[k] for p in taman) for k in (0, 1) for f in (min, max))
    cu, cv, s = (u0 + u1) / 2, (v0 + v1) / 2, 0.8
    for a, c, e, f_ in ((u0, u1, v0, v0 + 1.2), (u0, u1, v1 - 1.2, v1), (u0, u0 + 1.2, v0 + 1.2, v1 - 1.2), (u1 - 1.2, u1, v0 + 1.2, v1 - 1.2),
                        (u0 + 1.2, cu - 2.6, cv - s, cv + s), (cu + 2.6, u1 - 1.2, cv - s, cv + s), (cu - s, cu + s, v0 + 1.2, cv - 2.6), (cu - s, cu + s, cv + 2.6, v1 - 1.2),
                        (cu - 2.6, cu + 2.6, cv - 2.6, cv - 1.5), (cu - 2.6, cu + 2.6, cv + 1.5, cv + 2.6), (cu - 2.6, cu - 1.5, cv - 1.5, cv + 1.5), (cu + 1.5, cu + 2.6, cv - 1.5, cv + 1.5)):
        jalan_setapak(g, a, c, e, f_)
    # Sisi lain: jendela berpasangan seperti di foto dari halaman dalam.
    tiga, dua = [(1.0, 2.8), (4.6, 6.4), (8.0, 9.8)], [(1.0, 2.8), (4.8, 6.6)]
    g.windows((L, -W), (L, f), (1, 0), tiga, "teknik", 1.6, 3.6)
    g.windows((k, -W), (L, -W), (0, -1), tiga, "teknik", 1.6, 3.2)
    g.windows((k, -W), (k, W - 13.4), (-1, 0), tiga, "teknik", 1.6, 3.4)
    g.windows((-L, W - 13.4), (k, W - 13.4), (0, -1), dua, "teknik", 1.6, 2.8)
    g.windows((-L, W - 13.4), (-L, f), (-1, 0), dua, "teknik", 1.6, 3.6)


GOLD = ["#f2e8cd", "#dba132", "#f4ecd6", "#efe3c2", "#f2e8cd", "#dba132", "#f4ecd6"]


def pertanian(M, b):
    """Fakultas Pertanian: kembaran FEB dengan kotak krem-kuning dan sayap kanan cokelat keunguan."""
    gedung.feb(M, b, 2, "PERTANIAN", GOLD, "#f0e6cc", "#e07b1e", "#7b6560", "#2f62a8")


def lab_pertanian(M, b):
    """Laboratorium (video udara): putih, dua sayap menonjol, serambi beratap runcing gelap di tengah, atap dak bertumpuk."""
    g = Gedung(M, b, 1)
    L, W, dasar = g.L / 2, g.W / 2, "#f4f5f3"
    g.floor(2.0)
    inti = rect(-L + 1.5, L - 1.5, -W, W - 8)
    badan(g, inti, 8.0, dasar, [(1.0, 3.0), (4.9, 6.9)], w=2.6, step=3.8)
    g.flat_roof(inti, 8.0, 0.7)
    for s in (-1, 1):
        u = sorted((s * (L - 9.6), s * L))
        g.base(rect(*u, W - 17, W - 1), 4.4, dasar)
        for a, c, out, _ in g.edges(rect(*u, W - 17, W - 1)):
            g.windows(a, c, out, [(0.8, 3.4)], "teknik", 2.6, 3.0)
        blok = rect(u[0] - 0.3, u[1] + 0.3, W - 17.3, W)
        g.solid(blok, 4.3, 8.4, color="#fbfbfa", top="t-beton", top_color="#dcdad2", under=True)
        g.ring(blok, 0.4, 8.2, 9.0)
        for a, c, out, n in g.edges(blok):
            Sisi(g, a, c, out).bidang(1.2, n - 1.2, 5.6, 6.7, 0.06, "t-kaca", "#e6edf0")
    # Balkon di antara dua sayap, lalu lantai atas berkaca dengan lembar atap gelap.
    s = Sisi(g, (-L + 9.6, W - 8), (L - 9.6, W - 8), (0, 1))
    s.kotak(0.3, s.n - 0.3, 0, 2.2, 4.1, 5.2)
    lantai = rect(-L + 5, L - 5, -W + 7, W - 14)
    g.solid(lantai, 8.0, 10.2, "t-kaca", "#dfe7ea", "t-beton")
    a, c = rect(-L + 3.4, L - 3.4, -W + 5.4, W - 12.4), 4.2
    g.solid(a, 10.2, 10.55, color="#f4f5f3", top="t-beton", top_color="#e6e4dc", under=True)
    g.ring(g.grown(a, -0.3), c, 10.5, 10.85, "t-genteng", "#45434a")  # lembar gelap mengelilingi dak bertandon
    for u in (-3, 0, 3):
        g.tank(u, -W / 2 + 0.4 - 3, 10.55, "#2f62a8")
    # Serambi masuk.
    for u in (-4.4, 4.4):
        for v in (W - 5.4, W - 0.6, W + 2.6):
            g.box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, -SINK, 4.0)
    g.box(-5, 5, W - 6, W + 3.2, 3.8, 4.2)
    g.gable(-5, 5, W - 6, W + 3.2, 4.3, 2.5, 0.7, "t-genteng", "#3d3b40", "#fbfbfa", axis="v")
    m = Sisi(g, (-5, W + 3.2), (5, W + 3.2), (0, 1))
    m.lengkung(1.2, 7.6, 4.35, 6.25, 1.75, "#ffffff", "t-kisi", 0.06, "#e8ebea", 0.14)
    s.bukaan(s.n / 2 - 2.2, 4.4, 0.14, 3.2, "pintu", depth=0.2)
    tangga(g, -4.2, 4.2, W + 3.2, 3, 0.34, 0.45, "#a9aba9")


# ---------- Gedung kuliah lama ----------
LAMA = {  # dari video keliling kampus (2022) dan video udara (2025)
    "A": dict(dinding="#f4f3ee", tiang="#f0b92f", atas="#1f9f6a", lis=WHITE, ujung="#f4f3ee", atap="#8d5348", teritis="#7c3a36"),
    "FKIP": dict(dinding="#efbd3c", tiang="#22976f", atas="#efbd3c", lis="#22976f", ujung="#efbd3c", atap="#96584b", teritis="#8a4a40"),
    "B": dict(dinding="#f5f1e3", tiang="#ead27c", atas="#f5f1e3", lis=WHITE, ujung="#f5f1e3", atap="#7d4f50", teritis="#7d4f50"),
}
KACA, MINT = "#26323b", "#86d5ae"


def lama(M, b, turn=0, gaya="FKIP"):
    """Gedung kuliah tiga lantai beratap pelana, denah palang. Gedung A Pertanian putih-kuning dengan lantai atas hijau berjendela runcing;
    dua gedung FKIP kuning-hijau; Gedung B Pertanian krem dengan deret lengkung bulat di lantai dua dan kolong bertiang."""
    g, c = Gedung(M, b, turn), LAMA[gaya]
    L, W, tiang, lis = g.L / 2, g.W / 2, c["tiang"], c["lis"]
    inn = max(u for u, v in g.poly if abs(v) > W - 0.3)
    e0, e1 = (f(v for u, v in g.poly if u > L - 0.4) for f in (min, max))
    g.floor(1.4)
    g.base(rect(-inn, inn, -W, W), 10.5, c["dinding"])  # puncak dinding 10 cm di bawah lembar atap, supaya tidak tembus
    g.base(rect(-L, L, e0, e1), 9.9, c["dinding"])
    ukir = lambda m, t, h, w, k: (m.muka([(t - w, h), (t + w, h), (t, h + w * 0.52)], "t-plester", "#5d3d22", k), m.muka([(t - w + 0.5, h + 0.12), (t + w - 0.5, h + 0.12), (t, h + w * 0.52 - 0.14)], "t-kisi", "#e2a836", k + 0.05))
    g.gable(-inn, inn, -W, W, 10.6, 5.4, 1.5, "t-genteng", c["atap"], c["atas"], "#e4d9bb")
    for s in (-1, 1):
        g.gable(*sorted((s * (inn - 2), s * L)), e0, e1, 10.0, 4.0, 1.2, "t-genteng", c["atap"], c["ujung"], "#e4d9bb")

    def teritis(m, t, x, h):
        P = lambda q, k, y: (*m.p(q, k), y)
        g.slab([P(t - 0.12, 0.1, h + 0.42), P(t + x + 0.12, 0.1, h + 0.42), P(t + x + 0.12, 1.05, h + 0.02), P(t - 0.12, 1.05, h + 0.02)], "t-genteng", c["teritis"], c["teritis"], c["teritis"], 0.08)

    for v, s in ((W, 1), (-W, -1)):
        m, k = Sisi(g, (-inn, v), (inn, v), (0, s)), 9
        w = m.n / k
        for h0, h1 in ((3.45, 3.8), (7.0, 7.3)):
            m.kotak(0, m.n, 0, 0.16, h0, h1, tiang)
        if gaya == "A":
            m.bidang(0, m.n, 7.3, 10.5, 0.05, color=c["atas"])
        for i in range(k + 1):
            t = min(max(i * w, 0.25), m.n - 0.25)
            m.kotak(t - 0.25, t + 0.25, 0, 0.34, -SINK, 7.0 if gaya == "A" else 9.7, tiang)
            m.kotak(t - 0.35, t + 0.35, 0, 0.4, -SINK, 0.66, "#1f9f6a" if gaya == "A" else tiang)
            if gaya == "A" and i in (0, 1, k - 1, k):
                m.kotak(t - 0.25, t + 0.25, 0, 0.34, 7.3, 9.9, c["atas"])  # mengapit kaca tangga
        for i in range(k):
            t, x = i * w + 0.42, w - 0.84
            if gaya == "B":
                m.bukaan(t, x, 0.7, 2.9, "teknik")
                m.lengkung(t + 0.15, x - 0.3, 4.3, 6.8, 1.1, KACA, k=0.1, lis=lis, lebar=0.16, profil=BULAT)
                m.bukaan(t, x, 7.8, 9.5, "teknik")
            elif i in (0, k - 1):  # kaca tangga setinggi tiga lantai
                m.bidang(t, t + x, 0.62, 3.45, 0.22, "t-kaca", "#4b5a64")
                m.lengkung(t, x, 3.45, 9.9, 1.6, "#4b5a64", "t-kaca", 0.22, c["atas"] if gaya == "A" else lis, 0.16, 0.62, RUNCING)
            elif i in (1, k - 2):  # lajur kamar kecil: tiga jendela tinggi, lengkung atasnya buta
                for h in (2.1, 5.6):
                    for j in range(3):
                        m.bukaan(t + 0.15 + j * (x - 0.3) / 3, (x - 0.3) / 3 - 0.2, h, h + 0.6, "teknik")
                    teritis(m, t, x, h + 0.85)
                m.lengkung(t + 0.3, x - 0.6, 7.6, 9.6, 1.1, "#f7f6f1", k=0.1, lis=lis, lebar=0.14, profil=RUNCING)
            else:
                for h0, up in ((0.8, 2.85), (4.3, 6.35)):
                    m.bukaan(t, x, h0, up, "teknik")
                    teritis(m, t, x, up + 0.1)
                m.kotak(t + x * 0.6, t + x * 0.6 + 0.8, 0.14, 0.44, 3.86 if i % 2 else 7.36, 4.24 if i % 2 else 7.6, "#eceeed")  # pendingin ruangan
                m.lengkung(t + 0.3, x - 0.6, 7.65, 9.6, 1.1, KACA, k=0.1, lis=lis, lebar=0.18, profil=RUNCING)
    for s in (-1, 1):  # sisi pendek sayap di samping badan
        for e, q in ((e1, 1), (e0, -1)):
            m = Sisi(g, (s * inn, e), (s * L, e), (0, q))
            n = m.n
            for h in (3.45, 7.0):
                m.kotak(0, n, 0, 0.16, h, h + 0.32, tiang)
            m.kotak(n - 0.5, n, 0, 0.34, -SINK, 9.2, tiang)
            t = n / 2 - 1.1
            m.bukaan(t, 2.0, 0.8, 2.6, "teknik")
            if gaya == "B":
                m.bidang(0.4, n - 0.6, 3.9, 6.9, 0.06, color=MINT)
                m.bukaan(t, 2.0, 7.8, 9.3, "teknik")
            else:
                teritis(m, t - 0.2, 2.4, 2.75)
                m.lengkung(t, 2.0, 4.1, 6.7, 1.1, "#58c98d", "t-kisi", 0.08, "#1f8f60", 0.14, profil=RUNCING)
                for j in (0, 1):
                    m.lengkung(t + 0.1 + j * 1.05, 0.72, 7.7, 9.3, 0.6, KACA, k=0.1, lis="#1f9f6a", lebar=0.14, profil=RUNCING)
        m = Sisi(g, (s * L, e0), (s * L, e1), (s, 0))  # ujung gedung, di bawah segitiga berukir
        d = m.n / 2
        for h in (3.45, 7.0):
            m.kotak(0, m.n, 0, 0.16, h, h + 0.32, tiang)
        for i in range(6):
            t = 0.25 + (m.n - 0.5) * i / 5
            m.kotak(t - 0.25, t + 0.25, 0, 0.34, -SINK, 7.0 if 0 < i < 5 else 9.6, tiang)
        w = (m.n - 0.5) / 5
        for i in range(5):
            t = 0.25 + w * i + 0.4
            x = w - 0.8
            m.bukaan(t, x, *((0.14, 2.8, "pintu") if i == 2 else (0.8, 2.8, "teknik")))
            if gaya == "B" and i in (0, 4):
                m.bidang(t - 0.12, t + x + 0.12, 3.9, 6.9, 0.06, color=MINT)
            else:
                m.lengkung(t + 0.1, x - 0.2, 4.2, 6.7, 1.0, KACA if gaya != "A" else "#58c98d", "t-plester" if gaya != "A" else "t-kisi", 0.08, lis if gaya != "A" else "#1f8f60", 0.14, profil=BULAT if gaya == "B" else RUNCING)
        for i in range(5):  # deret jendela ramping di lantai atas
            m.lengkung(d - 2.6 + i * 1.08, 0.72, 7.7, 9.5, 0.4, KACA, k=0.1, lis="#1f9f6a" if gaya != "B" else "#e9e3cf", lebar=0.14, profil=BULAT)
        ukir(m, d, 10.35, 4.6, 0.05)
    serambi_lama(g, W, gaya, c)


def serambi_lama(g, W, gaya, c):
    """Serambi masuk di tengah muka: di FKIP beratap tiga susun berlis hijau dengan ukiran emas, di gedung lain satu pelana."""
    hijau, fkip = "#1f9f73", gaya == "FKIP"
    tiang, lis = (hijau, hijau) if gaya != "B" else (c["tiang"], "#e4d9bb")
    a, v1 = 3.2, W + 4.4
    tangga(g, -a + 0.4, a - 0.4, v1, 4, 0.56, 0.4, "#b9b4a8")
    g.box(-a, a, W, v1, -SINK, 0.6, "t-beton", "#cfcabd")
    for u in (-a + 0.35, a - 0.35):
        g.box(u - 0.3, u + 0.3, v1 - 0.7, v1 - 0.1, 0.6, 3.7, color=tiang)
    g.box(-a, a, W + 0.45, v1, 3.6, 4.0, color=tiang)
    g.gable(-a, a, W + 0.45, v1, 4.1, 2.0, 0.75, "t-genteng", c["atap"], "#e9b83c" if gaya != "B" else c["dinding"], lis, axis="v")
    m = Sisi(g, (-a, v1), (a, v1), (0, 1))
    m.muka([(a - 1.9, 4.25), (a + 1.9, 4.25), (a, 5.45)], "t-plester", "#5d3d22", 0.05)
    m.muka([(a - 1.5, 4.35), (a + 1.5, 4.35), (a, 5.3)], "t-kisi", "#e2a836", 0.1)
    if fkip:
        for r, h, kaki in ((2.3, 5.6, 4.8), (1.5, 7.0, 6.6)):  # dua susun atap limas di atas pelana
            v = W + 2.4
            g.box(-r + 0.5, r - 0.5, v - r + 0.5, v + r - 0.5, kaki, h + 0.75, color="#e9b83c")
            limas(g, -r, r, v - r, v + r, h + 0.9, h + 1.7, c["atap"], inset=r * 0.62, tepi=hijau)
        limas(g, -0.95, 0.95, W + 1.45, W + 3.35, 9.05, 9.9, c["atap"], tepi=hijau)
        g.box(-0.6, 0.6, W + 1.8, W + 3.0, 8.4, 8.8, color="#e9b83c")
    Sisi(g, (-3, W), (3, W), (0, 1)).bukaan(1.4, 3.2, 0.6, 3.1, "pintu", depth=0.46)


def psikologi_lama(M, b):
    """Gedung Psikologi (video keliling kampus dan video udara): dua lantai beratap dak, hijau dengan bidang kuning di tengah,
    jendela atas berlengkung runcing; di kedua ujungnya serambi berkolom hijau setinggi gedung beratap kuning tebal."""
    g = Gedung(M, b, 2)
    L, W, hijau, kuning = g.L / 2, g.W / 2, "#25ab80", "#f0c132"
    inn = max(u for u, v in g.poly if abs(v) > W - 0.3)
    e0, e1 = (f(v for u, v in g.poly if u > L - 0.4) for f in (min, max))
    g.floor(1.4)
    badan_ = rect(-inn, inn, -W, W)
    g.base(badan_, 8.4, hijau)
    g.flat_roof(badan_, 8.0, 0.75, "#cfd3cb", kuning)
    for v, s in ((W, 1), (-W, -1)):
        m, k = Sisi(g, (-inn, v), (inn, v), (0, s)), 9
        w = m.n / k
        m.kotak(0, m.n, 0, 0.42, 3.7, 4.15, hijau)
        m.kotak(-0.3, m.n + 0.3, 0, 0.5, 7.5, 8.5, kuning)
        for i in range(k * 2 + 1):  # balok hijau di lis atap
            t = min(max(i * w / 2, 0.2), m.n - 0.2)
            m.kotak(t - 0.18, t + 0.18, 0.5, 0.6, 7.7, 8.6, hijau)
        for i in range(k + 1):
            t = min(max(i * w, 0.24), m.n - 0.24)
            m.kotak(t - 0.24, t + 0.24, 0, 0.36, -SINK, 7.5, hijau)
        for i in range(k):
            t, x = i * w + 0.24, w - 0.48
            if 1 < i < k - 2:
                m.bidang(t, t + x, 4.15, 7.5, 0.05, color=kuning)
            m.bidang(t, t + x, 0.5, 3.7, 0.05, color=kuning if 0 < i < k - 1 else hijau)
            m.bukaan(t + 0.3, x - 0.6, *((0.14, 2.9, "pintu") if i == k // 2 else (0.9, 2.9, "teknik")))
            if 0 < i < k - 1:
                m.lengkung(t + 0.4, x - 0.8, 4.6, 7.0, 1.2, KACA, k=0.12, lis="#17805d" if 1 < i < k - 2 else "#7fd3b4", lebar=0.13, profil=RUNCING)
    for s in (-1, 1):
        u0, u1 = sorted((s * inn, s * (L + 0.5)))
        g.box(u0, u1, e0 - 0.6, e1 + 0.6, 6.7, 8.5, color=kuning, top="t-beton", top_color="#cfd3cb")
        g.box(u0, u1, e0, e1, -SINK, 0.4, "t-beton", "#cfcabd")
        g.box(*sorted((s * inn, s * (L - 1.2))), e0 + 0.4, e1 - 0.4, 3.7, 4.05, color="#e8e4d2", top="t-beton")
        for v in (e0 + 0.35, e0 / 3 + 0.1, e1 / 3 - 0.1, e1 - 0.35):
            g.box(s * L - 0.35, s * L + 0.35, v - 0.35, v + 0.35, 0.4, 6.7, color=hijau)
        m = Sisi(g, (s * inn, e0), (s * inn, e1), (s, 0))
        m.bidang(0.2, m.n - 0.2, 0.5, 3.7, 0.05, color=kuning)
        m.bidang(0.2, m.n - 0.2, 4.05, 6.7, 0.05, color=kuning)
        for i in range(4):
            t = m.n * i / 4 + 0.7
            m.bukaan(t, m.n / 4 - 1.4, *((0.4, 2.9, "pintu") if i in (1, 2) else (1.1, 2.9, "teknik")))
            m.lengkung(t, m.n / 4 - 1.4, 4.4, 6.5, 1.1, KACA, k=0.12, lis="#17805d", lebar=0.13, profil=RUNCING)
    papan(g, (("PROGRAM STUDI", 0.34), ("PSIKOLOGI", 0.38)), -8, W + 5.4, 3.8, 0.9, 2.5)
    for u in (-11.7, -10.3):  # menara air hijau di sebelah papan nama
        for v in (W + 4.6, W + 6.0):
            g.box(u - 0.12, u + 0.12, v - 0.12, v + 0.12, -SINK, 4.6, color=hijau)
    g.box(-12, -10, W + 4.3, W + 6.3, 4.6, 4.8, color=hijau)
    g.tank(-11, W + 5.3, 4.8, "#d9dee0")


# ---------- Bundaran dan bangunan lama di sekitarnya ----------
def kantor_pusat(M, b):
    """Bagian Umum dan Biro Akademik (video udara 2025 dan foto Google Maps): satu lantai, dinding kuning berpilar hijau, atap cokelat merah;
    serambi kendaraan di timur berpilar oker."""
    g = Gedung(M, b)
    kuning, hijau, atap = "#efc22f", "#45bd8b", "#80444a"
    g.floor(1.2)
    g.base(g.poly, 3.9, kuning)
    for a, c, out, n in g.edges(g.poly):
        s = Sisi(g, a, c, out)
        if n < 6:
            continue
        k = max(1, round(n / 4.2))
        w = n / k
        for i in range(k + 1):
            t = min(max(i * w, 0.35), n - 0.35)
            s.kotak(t - 0.35, t + 0.35, 0, 0.2, -SINK, 3.72, hijau)
        for i in range(k):
            s.bukaan(i * w + 0.9, w - 1.8, *((0.14, 2.7, "pintu") if i % 3 == 1 else (0.9, 2.7, "rumah")), depth=0.14)
    for u0, u1, warna in ((22, 37.3, "#a8655c"), (-37.3, -22, atap)):  # genteng sayap utara sudah pudar
        g.gable(u0, u1, -27.4, 20.8, 4.0, 3.6, 0.9, "t-genteng", warna, kuning, axis="v")
    g.hip(rect(-21.9, 21.9, -5.3, 20.1), 4.15, 4.8, 0.5, "t-genteng", atap)
    g.gable(-5.9, 6.3, -9.4, 0, 4.0, 2.2, 0.8, "t-genteng", atap, kuning, axis="v")  # serambi belakang
    # Atap silang di atas pintu gudang besar di sisi selatan, dan di atas pintu sisi utara.
    for s, v0, v1, e, pintu in ((-1, 8.6, 17.4, 1.8, "#6e3230"), (1, -16.4, -10.4, 1.4, "#3a4147")):
        u0, u1 = sorted((s * 37.3, s * (37.3 + e)))
        g.box(u0, u1, v0, v1, -SINK, 3.95, color=kuning)
        g.gable(*sorted((s * 31, s * (37.3 + e))), v0, v1, 4.0, 2.3 if s < 0 else 1.7, 0.8, "t-genteng", atap if s < 0 else "#a8655c", kuning)
        m = Sisi(g, (s * (37.3 + e), v0), (s * (37.3 + e), v1), (s, 0))
        x = m.n * (0.6 if s < 0 else 0.4)
        m.kotak((m.n - x) / 2 - 0.15, (m.n + x) / 2 + 0.15, 0, 0.08, -SINK, 3.2, "#e9e3d2")
        m.bidang((m.n - x) / 2, (m.n + x) / 2, 0.1, 3.05, 0.13, "t-kayu", pintu)
        for t in (0.35, m.n - 0.35):
            m.kotak(t - 0.35, t + 0.35, 0, 0.2, -SINK, 3.72, hijau)
    # Atap seng abu kebiruan di barat sayap selatan.
    g.slab([(-34, -37.5, 2.7), (-25, -37.5, 2.7), (-25, -28.6, 3.1), (-34, -28.6, 3.1)], "t-seng", "#93a3b4", "#7c8996", "#d4d9dc", 0.12)
    for u in (-33.6, -25.4):
        for v in (-37.1, -29):
            g.column(u, v, 0.08, -SINK, 2.6, "#aab3b8", seg=6)
    # Serambi kendaraan berpilar oker dengan ukiran emas di segitiga atapnya.
    for u in (-3.6, 4.5):
        for v in (24.4, 28.6):
            g.box(u - 0.55, u + 0.55, v - 0.55, v + 0.55, -SINK, 3.8, "t-seng", "#e0a24a")
    g.box(-4.4, 5.3, 20.8, 29.4, 3.7, 4.1, color="#f3ead0")
    g.gable(-4.4, 5.3, 19, 29.4, 4.2, 2.9, 0.8, "t-genteng", atap, "#e8c56a", axis="v")
    m = Sisi(g, (-4.4, 29.4), (5.3, 29.4), (0, 1))
    m.muka([(1.4, 4.4), (8.3, 4.4), (4.85, 6.4)], "t-kisi", "#d9a93f", 0.06)
    tulisan(g, (("BAGIAN UMUM", 0.42),), 0.45, 29.4, 3.76, color="#4a3a24")


def aula_sultan(M, b):
    """Aula Sultan (video profil 2019 dan citra satelit terbaru): aula putih berpilaster jambon, atap limas merah terangkat, menara
    di keempat sudut. Bangunan di mukanya, bekas kantor pusat, di citra satelit tinggal rangka tanpa atap."""
    g = Gedung(M, b)
    putih, jambon, atap = "#f3f1ec", "#e5c0ae", "#b04c46"
    u0, u1, v0, v1 = -14.6, 10.2, -17.4, 10.6
    g.floor(1.6)
    hall = rect(u0, u1, v0, v1)
    g.base(hall, 9.0, putih)
    for a, c, out, n in g.edges(hall):
        s, k = Sisi(g, a, c, out), 6
        w = n / k
        s.kotak(0, n, 0, 0.2, 4.6, 5.1, jambon)
        s.bidang(0.3, n - 0.3, 5.2, 5.7, 0.06, "t-kisi", "#d9b8a6")
        for i in range(k + 1):
            t = min(max(i * w, 0.3), n - 0.3)
            s.kotak(t - 0.3, t + 0.3, 0, 0.32, -SINK, 9.0, jambon)
        for i in range(k):
            s.lengkung(i * w + 0.75, w - 1.5, 0.6, 4.1, 1.5, "#3a4147", k=0.08, lis="#ffffff", lebar=0.16)
            for j in range(3):
                s.bukaan(i * w + w / 2 - 1.05 + j * 0.75, 0.6, 6.3, 8.3, "teknik")
    lebar = g.grown(hall, 0.5)
    g.solid(lebar, 9.0, 9.5, color=WHITE, top="t-beton", top_color="#d5d0c4", under=True)
    for a, c, out, n in g.edges(g.grown(hall, -0.6)):  # rangka baja gelap yang mengangkat atap
        s = Sisi(g, a, c, out)
        s.bidang(0, n, 9.5, 11.0, 0, color="#33302f")
        for i in range(9):
            s.kotak((n - 0.16) * i / 8, (n - 0.16) * i / 8 + 0.16, 0, 0.2, 9.5, 10.75, "#d8d4c8")
    g.hip(hall, 11.0, 6.4, 1.3, "t-genteng", atap)
    for u, v in ((u0 - 1, v0 - 0.2), (u1 + 1, v0 - 0.2), (u0 - 1, v1 + 0.2), (u1 + 1, v1 + 0.2)):
        g.box(u - 1.8, u + 1.8, v - 1.8, v + 1.8, -SINK, 10.4, color=putih)
        limas(g, u - 2.3, u + 2.3, v - 2.3, v + 2.3, 10.7, 13.6, atap)
        for out in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            d = (-out[1], out[0])
            s = Sisi(g, (u + (out[0] - d[0]) * 1.8, v + (out[1] - d[1]) * 1.8), (u + (out[0] + d[0]) * 1.8, v + (out[1] + d[1]) * 1.8), out)
            s.bidang(1.35, 2.25, 6.6, 9.4, 0.06, color="#3a4147")
    # Gerbang barat (+u) dengan satu lengkung besar, tampak di video sebagai pintu masuk perpustakaan.
    a0, a1, tepi = -2.2, 6.0, u1 + 7.4
    g.box(u1, tepi, a0, a1, 7.6, 9.4, color=putih, top="t-beton", top_color="#d5d0c4")
    for v in (a0, a1 - 1.3):
        g.box(tepi - 1.3, tepi, v, v + 1.3, -SINK, 7.6, color=putih)
        g.box(u1, u1 + 1.0, v, v + 1.3, -SINK, 7.6, color=putih)
    p = Sisi(g, (tepi, a0), (tepi, a1), (1, 0))
    p.gapit(1.3, p.n - 2.6, 4.2, 7.6, 2.9, putih, -0.1, jambon, 0.22)
    p.kotak(0, p.n, 0, 0.18, 8.7, 9.4, jambon)
    tulisan(g, (("PERPUSTAKAAN", 0.62),), tepi, (a0 + a1) / 2, 7.95, (1, 0), "#5a4a44")
    Sisi(g, (u1, a0), (u1, a1), (1, 0)).bukaan(2.4, 3.4, 0.14, 3.3, "pintu", depth=0.42)
    # Rangka bangunan muka tanpa atap.
    r0, r1, w0, w1, abu = -17.6, 14.2, 12.9, 18.6, "#cfcdc4"
    rangka = rect(r0, r1, w0, w1)
    g.ring(rangka, 0.4, -SINK, 7.6, color=abu)
    g.quad([(*p, 0.3) for p in g.grown(rangka, -0.4)], "t-beton", "#8b8a80", (0, 0, 1))
    for i in range(1, 8):  # balok melintang yang tersisa
        u = r0 + (r1 - r0) * i / 8
        g.box(u - 0.16, u + 0.16, w0 + 0.4, w1 - 0.4, 3.5, 3.9, "t-beton", "#a9a79d")
        g.box(u - 0.16, u + 0.16, w0 + 0.4, w1 - 0.4, 7.0, 7.4, "t-beton", "#a9a79d")
    for a, c, out, n in g.edges(g.grown(rangka, 0.05)):
        s, k = Sisi(g, a, c, out), max(1, round(n / 3.9))
        w = n / k
        for i in range(k):
            s.lengkung(i * w + 0.7, w - 1.4, 0.3, 3.1, 1.2, "#2b2c2b", k=0.04)
            s.bidang(i * w + 0.8, (i + 1) * w - 0.8, 4.8, 6.5, 0.04, color="#33363a")


def gerbang(M, blocks):
    """Gerbang (video keliling kampus): putih berlis merah jingga, bagian dalam hijau, tulisan dan lambang di balok atas."""
    g = Gedung(M, blocks[1], 3)
    putih, merah, hijau = "#f4f4f0", "#c8543a", "#1f8a57"
    for u0, u1, dalam in ((-10.4, -8.1, (1,)), (-1.3, 1.3, (-1, 1)), (8.1, 10.4, (-1,))):
        g.box(u0, u1, -2, 2, -SINK, 5.7, color=putih)
        for s in dalam:
            g.box(*sorted((u1 if s > 0 else u0, (u1 if s > 0 else u0) + s * 0.05)), -2, 2, -SINK, 5.65, color=hijau)
        for v in (-1, 1):  # lis tipis di muka tiang
            m = Sisi(g, (u0, v * 2), (u1, v * 2), (0, v))
            for t in (0.22, m.n - 0.3):
                m.bidang(t, t + 0.08, 0.3, 5.7, 0.05, color=merah)
    g.box(-10.4, 10.4, -2, 2, 5.7, 7.3, color=putih)
    g.box(-10.7, 10.7, -2.3, 2.3, 7.3, 7.6, color=putih)
    for u0, u1 in ((-8.1, -1.3), (1.3, 8.1)):
        g.box(u0, u1, -2, 2, 5.65, 5.7, color=hijau)
    for v in (-1, 1):
        m = Sisi(g, (-10.4, v * 2), (10.4, v * 2), (0, v))
        for h in (5.85, 7.08):
            m.bidang(0.2, m.n - 0.2, h, h + 0.08, 0.05, color=merah)
        r = g.facing((0, v))[0][0]
        g.emblem(-r * 9.25, v * 2, 6.5, 0.95, (0, v))
        g.letters("SELAMAT DATANG DI UNIVERSITAS MALIKUSSALEH", r * 0.7, v * 2, 6.27, 0.62, (0, v), "#8d9296", 0.015)


def tugu(M, b):
    """Tugu bundaran (video udara 2025): menara putih meruncing dari sirip tegak berpucuk emas di atas undakan bundar putih,
    dikelilingi bak rumput melengkung dan cincin bata merah muda."""
    g = Gedung(M, b)
    lingkar = lambda r, n=32: [(math.cos(2 * math.pi * k / n) * r, math.sin(2 * math.pi * k / n) * r) for k in range(n)]
    g.ring(lingkar(10.4), 1.5, -SINK, 0.1, "t-beton", "#c9a49b")
    for r, h in ((5.6, 0.25), (5.0, 0.5), (4.4, 0.75)):
        g.solid(lingkar(r), -SINK, h, color="#f1f0eb")
    g.solid(lingkar(3.2), -SINK, 1.6, color="#dcdad2")
    g.solid(lingkar(3.3), 1.45, 1.7, color="#f6f6f2", under=True)
    lereng(g, lingkar(1.5, 8), 1.7, lingkar(1.0, 8), 8.4, "t-kisi", "#ffffff")
    for k in range(8):
        a = 2 * math.pi * (k + 0.5) / 8
        d, e = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
        P = lambda r, s, h: (d[0] * r + e[0] * s, d[1] * r + e[1] * s, h)
        t, r0, r1, top = 0.36, 2.35, 1.5, 8.7 + (k % 2) * 0.45
        for s in (-1, 1):
            g.quad([P(0.7, s * t, 1.7), P(r0, s * t, 1.7), P(r1, s * t, top - 0.5), P(0.7, s * t, top)], "t-plester", "#f8f8f5", (e[0] * s, e[1] * s, 0))
        g.quad([P(r0, -t, 1.7), P(r0, t, 1.7), P(r1, t, top - 0.5), P(r1, -t, top - 0.5)], "t-plester", "#f8f8f5", (*d, 0))
        g.quad([P(0.7, -t, 1.7), P(0.7, t, 1.7), P(0.7, t, top), P(0.7, -t, top)], "t-plester", "#f8f8f5", (-d[0], -d[1], 0))
        g.quad([P(r1, -t, top - 0.5), P(r1, t, top - 0.5), P(0.7, t, top), P(0.7, -t, top)], "t-plester", "#f8f8f5", (*d, 1))
        putar(g, d[0] * 1.1, d[1] * 1.1, top - 0.35, [(0.09, 0), (0.17, 0.25), (0.14, 0.5), (0.04, 0.8), (0, 0.95)], "#c9a13c", 6)
    for out in ((0, 1), (1, 0), (0, -1), (-1, 0)):  # lambang di empat arah, di kaki menara
        s = Sisi(g, (out[0] * 3.45 + out[1] * 0.8, out[1] * 3.45 - out[0] * 0.8), (out[0] * 3.45 - out[1] * 0.8, out[1] * 3.45 + out[0] * 0.8), out)
        s.kotak(0, 1.6, -0.7, 0, -SINK, 2.3, "#f6f6f2")
        g.emblem(out[0] * 3.45, out[1] * 3.45, 1.55, 1.15, out)
    for k in range(6):  # bak rumput melingkar dengan enam celah tangga di antaranya
        q = [math.radians(60 * k + 12 + 36 * j / 5) for j in range(6)]
        pts = [(math.cos(a) * 8.0, math.sin(a) * 8.0) for a in q] + [(math.cos(a) * 6.8, math.sin(a) * 6.8) for a in q[::-1]]
        g.solid(pts, -SINK, 0.5, color="#f6f6f2")
        g.quad([(*p, 0.56) for p in g.grown(pts, -0.16)], "t-plester", "#7c9a4c", (0, 0, 1))


def taman_kita(M, b):
    """Taman Unimal Rumah Kita di barat laut bundaran (foto berita universitas, letaknya dari citra satelit): papan kayu jingga di antara
    empat batu putih berujung runcing, tulisan putih di lereng beton, dan bedeng bunga bundar."""
    g = Gedung(M, b)  # +v menghadap bundaran
    g.box(-5.2, 5.2, -1.6, 1.4, -SINK, 0.5, "t-beton", "#d6d2c6")
    for i in range(25):  # bilah kayu
        g.box(-2.4 + i * 0.2 - 0.06, -2.4 + i * 0.2 + 0.06, -0.05, 0.05, 0.5, 2.0, color="#dc8f3c")
    for u in (-2.5, 2.5):
        g.box(u - 0.09, u + 0.09, -0.09, 0.09, 0.5, 2.25, color="#c97a2c")
    g.box(-2.4, 2.4, 0.05, 0.13, 1.35, 1.95, color="#f0c62e")
    g.letters("Unimal Rumah Kita", 0, 0.13, 1.53, 0.46, (0, 1), "#2c261a", 0.02)
    batu = [(-0.55, 0), (0.55, 0), (0.62, 1.5), (0.5, 2.1), (0.22, 2.55), (0, 2.75), (-0.22, 2.55), (-0.5, 2.1), (-0.62, 1.5)]
    for s in (-1, 1):
        for u, v, k in ((3.3, -0.25, 1.0), (4.35, 0.35, 0.86)):
            g.panel([(x * k, y * k) for x, y in batu], s * u, v, 0.5, (0, 1), "#f3f1e6", 0.28, back=True)
            g.panel([(x * k * 0.74, 0.25 + y * k * 0.8) for x, y in batu], s * u, v + 0.28, 0.5, (0, 1), "#efe9d2", 0.04, "t-kisi")
    # Lereng beton dengan tulisan rebah.
    g.slab([(-4.2, 1.4, 0.5), (4.2, 1.4, 0.5), (4.2, 4.6, 0.12), (-4.2, 4.6, 0.12)], "t-beton", "#c9c6bb", edge="#b7b3a7", thick=0.4)
    for teks, v0, x in (("UNIMAL", 3.0, 1.15), ("RUMAH KITA", 4.25, 0.95)):
        rebah(g, teks, 0, v0, lambda v: 0.5 - (v - 1.4) * 0.38 / 3.2, x, "#fbfbf8")
    # Bedeng bundar berlis hijau dengan bunga berlapis.
    c = lambda r, n=28: [(-2.2 + math.cos(2 * math.pi * k / n) * r, 8.0 + math.sin(2 * math.pi * k / n) * r) for k in range(n)]
    g.solid(c(3.2), -SINK, 0.16, "t-beton", "#2f9a86", top_color="#86ab53")
    for r, h, warna in ((2.5, 0.34, "#f4f3ec"), (2.35, 0.42, "#e2c33a"), (1.9, 0.5, "#6f9a45"), (1.1, 0.72, "#7a2f55")):
        g.solid(c(r, 20), 0.1, h, color=warna)


# ---------- Bangunan panjang beratap pelana ----------
def prodi_baru(M, b):
    """Gedung Prodi Baru (video keliling kampus): dua bangunan satu lantai beratap perisai marun, dinding kuning, serambi berkolom hijau."""
    g = Gedung(M, b)
    L, W, kuning, hijau, atap, h = g.L / 2, g.W / 2, "#eebd35", "#2f9f62", "#8c3f55", 4.1
    f = W - 2
    g.floor(1.2)
    g.base(rect(-L, -L + 5, -W + 1, f - 1), 3.2, kuning)  # ruang tambahan rendah di ujung timur
    g.flat_roof(rect(-L, -L + 5, -W + 1, f - 1), 3.2, 0.3)
    for u0, u1 in ((-L + 5, -10.6), (-6.4, L)):
        pts = rect(u0, u1, -W, f)
        g.base(pts, h, kuning)
        for a, c, out, n in g.edges(pts):
            s, k = Sisi(g, a, c, out), max(1, round(n / 4.1))
            w = n / k
            for i in range(k):
                if out[1] > 0.5 and i % 3 == 1:
                    s.bukaan(i * w + w / 2 - 0.9, 1.8, 0.14, 2.7, "pintu", tint="#dfe4e6")
                else:
                    s.bukaan(i * w + 0.6, w - 1.2, 1.1, 2.7, "teknik")
        s = Sisi(g, (u0, f), (u1, f), (0, 1))
        s.kotak(0, s.n, 1.5, 1.8, 3.15, h, kuning)
        s.kotak(0, s.n, 1.46, 1.86, 3.0, 3.15, hijau)
        k = round(s.n / 4.1)
        for i in range(k + 1):
            t = min(max(s.n * i / k, 0.2), s.n - 0.2)
            s.kotak(t - 0.18, t + 0.18, 1.48, 1.84, -SINK, 3.0, hijau)
        s.kotak(0, s.n, 1.8, 2.05, -SINK, 0.3, hijau)
        g.hip(rect(u0, u1, -W, W - 0.2), h, 2.9, 0.9, "t-seng", atap, "#e9e0c4")
    g.letters("GEDUNG PRODI BARU", (L - 6.4) / 2, W - 0.2, 3.4, 0.55, (0, 1), "#fbfaf4", 0.03)


def informatika(M, b):
    """Gedung bertanda Jurusan Informatika: atap merah dan dinding hijau tampak di video udara dari kejauhan; rinciannya perkiraan.
    Tanpa papan nama karena belum ada foto mukanya."""
    g = Gedung(M, b)
    hijau, atap = "#58b98a", "#8a3b3c"
    g.floor(1.6)
    g.base(g.poly, 5.3, "#eef1e4")
    g.skirt(g.poly, 0.1, 4.6, 5.3, hijau)
    for a, c, out, n in g.edges(g.poly):
        s, k = Sisi(g, a, c, out), max(1, round(n / 4))
        w = n / k
        for i in range(k + 1):
            t = min(max(i * w, 0.22), n - 0.22)
            s.kotak(t - 0.22, t + 0.22, 0, 0.26, -SINK, 4.6, hijau)
        if n > 6:
            for i in range(k):
                s.bukaan(i * w + 0.7, w - 1.4, *((0.14, 2.9, "pintu") if out[1] > 0.5 and i % 4 == 1 else (1.1, 3.1, "teknik")))
    v0, v1 = min(v for _, v in g.poly), 8.9
    g.gable(-28, 28, v0, v1, 5.4, 4.4, 1.0, "t-seng", atap, "#eef1e4")
    g.gable(-9.4, 9.2, 0, g.W / 2, 5.5, 3.4, 0.8, "t-seng", atap, "#eef1e4", axis="v")


def klinik(M, blocks):
    """Klinik (video keliling kampus): dinding putih, atap hijau tua dan jingga, teritis baja hitam bersiku, papan nama hijau dan sirip
    putih yang menjulang di atas teritis, tanjakan dengan susuran baja."""
    for i, (b, turn, atap) in enumerate(zip(blocks, (2, 0), ("#2f6650", "#c9663c"))):
        g = Gedung(M, b, turn)
        L, W, h = g.L / 2, g.W / 2, 3.9
        g.floor(1.2, step=i)
        f = W - 2.2
        badan(g, rect(-L, L, -W, f), h, "#f4f3ef", [(1.0, 2.6)], "rumah", 1.5, 3.0)
        g.hip(rect(-L, L, -W, f), h, 2.4, 0.5, "t-seng" if i == 0 else "t-genteng", atap)
        s = Sisi(g, (-L, f), (L, f), (0, 1))
        s.bukaan(L - 1.3, 2.6, 0.14, 2.7, "pintu", depth=0.2)
        g.slab([(-L, f + 0.55, 3.45), (L, f + 0.55, 3.45), (L, f + 2.5, 3.15), (-L, f + 2.5, 3.15)], "t-seng", "#3c3634", "#4a4340", "#7a4038", 0.09)
        n = 7
        for k in range(n + 1):  # tiang dan siku rangka baja
            t = 0.15 + (2 * L - 0.3) * k / n
            s.kotak(t - 0.04, t + 0.04, 2.2, 2.28, -SINK, 3.05, "#2b2a2a")
            s.kotak(t - 0.03, t + 0.03, 0.3, 2.2, 2.7, 2.77, "#2b2a2a")
        s.kotak(0, s.n, 2.2, 2.27, 2.68, 2.76, "#2b2a2a")
        s.kotak(0, s.n, 0, 2.2, -SINK, 0.4, "#c9c6bd", "t-beton")
        for k in (0.75, 1.0, 1.25):  # susuran di tepi teras, terbuka di depan pintu
            s.kotak(0.3, L - 2, 2.1, 2.14, k, k + 0.05, "#c3c9cc")
            s.kotak(L + 2, 2 * L - 0.3, 2.1, 2.14, k, k + 0.05, "#c3c9cc")
        if i == 0:
            g.box(L * 0.55, L * 0.55 + 1.7, f + 0.05, f + 0.45, 3.5, 6.6, color="#eef2f5")
            g.box(-L + 0.3, -L + 5.3, f + 0.05, f + 0.4, 3.5, 7.1, color="#eef2f5")  # papan nama hijau berbingkai putih
            g.box(-L + 0.5, -L + 5.1, f + 0.4, f + 0.45, 3.5, 6.95, color="#1f5a4c")
            tulisan(g, (("KLINIK KESEHATAN", 0.32), ("UNIVERSITAS MALIKUSSALEH", 0.28)), -L + 2.8, f + 0.45, 6.0, color="#e9ede9", jarak=1.7)


def asrama(M, b):
    """Rusunawa: empat lantai, 72 kamar (berita universitas), dua deret beratap merah yang bertambal seng abu di citra satelit.
    Dinding putih berlis jingga tampak di foto papan namanya; pembagian jendela dan tangga perkiraan."""
    g = Gedung(M, b)
    L, W, jingga, h = g.L / 2, g.W / 2, "#d9783f", 12.8
    g.floor(1.6)
    for s in (-1, 1):
        v = sorted((s * 2.2, s * W))
        pts = rect(-L, L, *v)
        g.base(pts, h - 0.1, "#f2efe8")
        for a, c, out, n in g.edges(pts):
            m = Sisi(g, a, c, out)
            for r in range(1, 4):
                m.kotak(0, n, 0, 0.12, r * 3.2 - 0.15, r * 3.2 + 0.15, jingga)
            if n < 12:
                for r in range(4):
                    m.bukaan(n / 2 - 0.7, 1.4, r * 3.2 + 1.0, r * 3.2 + 2.5, "rumah")
                continue
            k = 18  # delapan belas kamar per lantai di dua deret: sembilan per deret, dua jendela tiap kamar
            w = n / k
            for i in range(k):
                for r in range(4):
                    if out[1] * s > 0:
                        m.bukaan(i * w + 0.7, w - 1.4, r * 3.2 + 1.0, r * 3.2 + 2.6, "rumah")
                        if i % 2 == 0 and r:
                            m.kotak(i * w + 0.5, (i + 1) * w - 0.5, 0.14, 0.9, r * 3.2 - 0.1, r * 3.2 + 0.7, "#e9e4d8")  # balkon jemuran
                    elif i % 2 == 0:
                        m.bukaan(i * w + 0.9, 1.3, r * 3.2 + 0.2, r * 3.2 + 2.4, "pintu")
            for i in range(0, k + 1, 3):
                t = min(max(i * w, 0.2), n - 0.2)
                m.kotak(t - 0.2, t + 0.2, 0, 0.3, -SINK, h, jingga)
        g.gable(-L, L, *v, h, 2.2, 0.6, "t-seng", "#9c4242", "#f2efe8")
        dv = (v[1] - v[0]) / 2
        lo, tengah = h - 2.2 * 0.6 / dv, sum(v) / 2
        for e in (-1, 1):  # sebagian lembar atap sudah diganti seng abu
            q = [(-4 if s < 0 else 8, tengah + e * (dv + 0.6), lo + 0.05), (L + 0.62, tengah + e * (dv + 0.6), lo + 0.05)]
            g.quad([*q, (q[1][0], tengah, h + 2.25), (q[0][0], tengah, h + 2.25)], "t-seng", "#a9adb0" if s < 0 else "#b3b6b8", (0, 0, 1))
    for u in (-L + 4, 0, L - 4):  # tangga penghubung dua deret
        g.box(u - 2.2, u + 2.2, -2.2, 2.2, -SINK, h - 0.4, color="#e9e4d8", top="t-beton")
    m = Sisi(g, (-L, W), (L, W), (0, 1))
    m.bukaan(L - 1.6, 3.2, 0.14, 2.6, "pintu", depth=0.34)
    g.slab([(-3, W + 0.35, 3.0), (3, W + 0.35, 3.0), (3, W + 3, 2.8), (-3, W + 3, 2.8)], "t-beton", "#e2ded2", thick=0.25)
    for u in (-2.6, 2.6):
        g.column(u, W + 2.6, 0.16, -SINK, 2.6, seg=8)


# ---------- Halaman parkir rektorat dan auditorium ----------
# Diukur dari citra satelit Google 2026 dalam (u, v) meter: u ke timur sepanjang jalan di antara rektorat dan parkir selatan,
# v ke selatan, dari simpang di selatan auditorium. Tiap halaman: persegi beton, pulau rumput, dan tepi tanpa kanstin.
HALAMAN = [
    (  # belakang dan barat rektorat, jalan setapak ke auditorium, lalu belakang dan sisi barat auditorium
        [(-196.5, -189, -78, -54), (-207, -189, -54, -13.5), (-189, -92.7, -42.5, -13.5), (-134.5, -131, -13.5, -3), (-125, -117.5, -13.5, -3),
         (-117.5, -92.7, -13.5, -5.5), (-92.7, -73.5, -17, -12.5),
         (-73.5, -6.5, -27, -6), (-73.5, -69, -85, -27), (-41.5, -35.5, -6, -3)],
        [(-192.3, -192, -46, -33), (-194, -191.5, -33, -19.5), (-191.5, -130.5, -21, -19.5), (-115, -92.7, -20.5, -19), (-117.5, -114, -24.5, -19),
         (-131, -125, -20, -13.5), (-126.5, -124.5, -24.5, -20), (-117.5, -114.5, -8.5, -5.5), (-43, -41.5, -9, -6), (-35.5, -31, -8, -6)],
        [(-190, -91, -79, -37), (-70.5, 0, -86, -26), (-135, -35, -3.1, -2.9)],
    ),
    (  # parkir selatan
        [(-184, -8.3, 12.5, 33.8)],
        [(-163.5, -157, 16.5, 18.5), (-165, -159, 30, 33.8), (-147.5, -142, 12.5, 31), (-152, -137, 31, 33.8),
         (-131, -119.5, 17, 19), (-127.5, -123.5, 19, 31), (-132, -119, 31, 33.8), (-107, -103.5, 12.5, 31), (-111, -99, 31, 33.8),
         (-90, -79, 17, 19), (-87, -83, 19, 31), (-90.5, -79, 31, 33.8), (-67.5, -63.5, 12.5, 29.5), (-70, -57.5, 29.5, 32.5),
         (-51, -39, 15, 17), (-47, -43.5, 17, 29.5), (-50, -38, 29.5, 32), (-31, -19, 14.5, 16), (-27.5, -23.5, 16, 29), (-31, -19, 29, 32)],
        [(-185, 0, 33.7, 33.9), *((u - 1.3, u + 1.3, 12.4, 12.6) for u in (-154.2, -115.8, -74.8, -35.2))],
    ),
    (  # parkir timur, dua petak yang dipisah jalur rumput
        [(3.4, 59, -75.5, -35.2), (3.4, 42, -99.5, -78.2), (42, 59, -103.3, -78.2)],
        [(5.5, 8.7, -63, -41.5), (8.7, 13, -43.7, -41.5), (8.7, 12.5, -64, -62), (20.5, 30, -69.5, -67.2), (24.2, 27.3, -67.2, -44.3), (21, 30.5, -44.3, -42),
         (40.3, 49.4, -69, -67), (43.4, 46.3, -67, -44.3), (40, 49.4, -44.3, -42), (3.4, 10, -80.2, -78.2), (3.4, 8, -98, -83.5),
         (10.5, 41.5, -92.6, -92.3), (10.4, 10.7, -94.5, -91), (41.3, 41.6, -94, -90.5), (10.5, 41.5, -85.8, -85.5), (10.4, 10.7, -88, -84.5), (41.3, 41.6, -87, -83.5),
         (44.8, 47, -101.5, -83), (52.4, 52.7, -99.7, -83), (50.8, 54.2, -99.9, -99.6), (50.8, 54.2, -83.2, -82.9)],
        [(3.3, 3.5, -100, -35), (6, 34, -35.3, -35.1)],
    ),
]
KANSTIN = 0.15


def kanstin(g, a, b, k):
    """Kanstin bercat kuning-hitam dari a ke b; `k` = arah ke sisi rumputnya."""
    n = max(1, round(math.dist(a, b) / 2))
    titik = [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n + 1)]
    tinggi = [setinggi_tanah(g, p)[2] for p in titik]
    if max(tinggi) - min(tinggi) < 0.01:
        titik = [a, b]
    luar = lambda p: (p[0] + k[0] * KANSTIN, p[1] + k[1] * KANSTIN)
    H = lambda p, h: (*p, setinggi_tanah(g, p, h)[2])
    def bidang(p, q, r, s, out, t0, t1):  # p-q kaki, r-s bibir
        g.quad([p, q, r, s], "t-kanstin", "#ffffff", out, [(t0, 0), (t1, 0), (t1, 1), (t0, 1)])
    for p, q in zip(titik, titik[1:]):
        t0, t1, r, s = math.dist(a, p), math.dist(a, q), luar(q), luar(p)
        bidang(H(p, 0), H(q, 0), H(q, 0.22), H(p, 0.22), (-k[0], -k[1], 0), t0, t1)
        bidang(H(p, 0.22), H(q, 0.22), H(r, 0.22), H(s, 0.22), (0, 0, 1), t0, t1)
        bidang(H(s, -0.3), H(r, -0.3), H(r, 0.22), H(s, 0.22), (*k, 0), t0, t1)
    d = ((b[0] - a[0]) / math.dist(a, b), (b[1] - a[1]) / math.dist(a, b))
    for p, s in ((a, -1), (b, 1)):
        bidang(H(p, -0.3), H(luar(p), -0.3), H(luar(p), 0.22), H(p, 0.22), (d[0] * s, d[1] * s, 0), 0, 0.2)


def petak(g, isi, pulau, buka):
    """Satu halaman beton: gabungan persegi `isi` (u0, u1, v0, v1) dikurangi `pulau`; tepinya berkanstin kecuali yang di dalam `buka`."""
    us, vs = (sorted({r[k] for r in (*isi, *pulau) for k in ks}) for ks in ((0, 1), (2, 3)))
    di = lambda u, v, daftar: any(r[0] < u < r[1] and r[2] < v < r[3] for r in daftar)
    tengah = lambda s, i: (s[i] + s[i + 1]) / 2
    beton = {(i, j) for i in range(len(us) - 1) for j in range(len(vs) - 1) if di(tengah(us, i), tengah(vs, j), isi) and not di(tengah(us, i), tengah(vs, j), pulau)}
    sisa = set(beton)
    for i, j in sorted(beton):  # petak bersebelahan digabung menjadi persegi sebesar mungkin
        if (i, j) in sisa:
            e, f = i + 1, j + 1
            while (e, j) in sisa:
                e += 1
            while all((k, f) in sisa for k in range(i, e)):
                f += 1
            sisa -= {(k, m) for k in range(i, e) for m in range(j, f)}
            selimut(g, rect(us[i], us[e], vs[j], vs[f]))
    for datar, A, B in ((True, us, vs), (False, vs, us)):  # garis tepi sejajar u, lalu sejajar v
        uv = lambda a, b: (a, b) if datar else (b, a)
        ada = lambda a, b: uv(a, b) in beton
        for b in range(len(B)):
            tepi = lambda a: 0 if a >= len(A) - 1 or di(*uv(tengah(A, a), B[b]), buka) else ada(a, b) - ada(a, b - 1)
            sudut = lambda a: sum(ada(x, y) for x in (a - 1, a) for y in (b - 1, b))
            # Di sudut luar garis u diperpanjang, di sudut dalam garis v dipendekkan: tiap sudut diisi satu kanstin saja.
            ujung = lambda a: KANSTIN * ((sudut(a) == 1) if datar else -(sudut(a) == 3))
            a = 0
            while a < len(A) - 1:
                s, e = tepi(a), a + 1
                while s and tepi(e) == s:
                    e += 1
                t0, t1 = A[a] - ujung(a), A[e] + ujung(e)
                if s and t1 - t0 > 0.01:
                    kanstin(g, uv(t0, B[b]), uv(t1, B[b]), uv(0, -s))
                a = e


def tangga_lereng(g, u0, u1, v0, v1, naik=0.17):
    """Tangga beton dari jalan (v0) naik ke halaman (v1): tiap anak tangga mulai di tempat lereng mencapai tingginya."""
    H = lambda v: max(setinggi_tanah(g, (u, v), 0.03)[2] for u in (u0, (u0 + u1) / 2, u1))
    mulai, h, n = v0, H(v0), round((v1 - v0) / 0.05)
    for k in range(1, n + 1):
        v = v0 + (v1 - v0) * k / n
        if H(v) > h or k == n:
            g.box(u0, u1, mulai, v, h - 1.2, h, "t-beton", "#d6d1c4")
            for u in (u0 - 0.2, u1):
                g.box(u, u + 0.2, mulai, v, h - 1.2, h + 0.15, "t-beton", "#ebe8de")
            mulai, h = v, min(h + naik, H(v1))


def halaman(M, S):
    """Semua lantai luar kampus Reuleut: empat halaman parkir berpulau rumput, tangganya, dan pelataran kecil di lokasi lain."""
    # Titik nol (u, v) di data (-8544.5, -2925.6); denah adegan dikurangi `origin` Reuleut di data/campus.ts (-8845, -3085).
    uv = lambda u, v: (300.5 + u * 0.9473 - v * 0.3203, 159.4 + u * 0.3203 + v * 0.9473)
    g = Gedung(M, {"pts": [uv(*p) for p in rect(-100, 100, -50, 50)], "y": 0, "h": 0})
    for p in HALAMAN:
        petak(g, *p)
    for u in (-154.2, -115.8, -74.8, -35.2):
        tangga_lereng(g, u - 1.1, u + 1.1, 3.6, 12.5)
    for l in S["locations"]:
        for b in l["blocks"]:
            if b["style"] == "plaza" and l["id"] not in ("rektorat-reuleut", "auditorium"):
                p = Gedung(M, b)
                selimut(p, p.grown(p.poly, -0.15))  # tidak menindih cincin bata tugu


# ---------- Bangunan lain ----------
def besar(M, b):
    """Gedung kuliah baru di timur GKU D, masih dibangun di video 2025: rangka beton tiga lantai dengan atap putih (perkiraan)."""
    g = Gedung(M, b)
    L, W, h = g.L / 2, g.W / 2, 11.4
    g.floor(2.0)
    pts = rect(-L, L, -W + 1.2, W - 1.2)
    g.base(pts, h, "#d9d7cf")
    for a, c, out, n in g.edges(pts):
        s, k = Sisi(g, a, c, out), max(1, round(n / 5.6))
        w = n / k
        for r in range(1, 3):
            s.kotak(-0.9 * abs(out[1]), n + 0.9 * abs(out[1]), 0, 0.9, r * 3.8 - 0.25, r * 3.8 + 0.2, "#c4c2b9", "t-beton")
        for i in range(k + 1):
            t = min(max(i * w, 0.3), n - 0.3)
            s.kotak(t - 0.3, t + 0.3, 0, 0.7, -SINK, h, "#cfcdc4", "t-beton")
        for i in range(k):
            for r in range(3):
                s.bukaan(i * w + 0.8, w - 1.6, r * 3.8 + 0.9, r * 3.8 + 3.1, "teknik")
    g.flat_roof(pts, h, 0.8, "#cbc9c0", "#d9d7cf")
    g.box(-L + 14, L - 14, -W + 6, W - 6, h, h + 1.4, color="#e4e4df")
    g.barrel(-L + 14, L - 14, -W + 6, W - 6, h + 1.4, 2.2, "u", (0.8, 0.8), "#f5f7f8", "#e4e4df")


def rangka(M, b):
    """Gedung kuliah yang belum selesai di barat Psikologi (video 2022 dan 2025): rangka beton tiga lantai, sebagian sudah beratap cokelat merah."""
    g = Gedung(M, b)
    L, W, beton = g.L / 2, g.W / 2, "#b7b2a8"
    g.floor(0.8)
    inti = rect(-L + 4, L - 4, -W + 4, W - 4)
    g.base(inti, 11.2, "#8f8b83", "t-beton", plinth=None)
    for a, c, out, n in g.edges(inti):
        s, k = Sisi(g, a, c, out), max(1, round(n / 5.8))
        for i in range(k):
            for r in range(3):
                s.bidang(n * i / k + 1.0, n * (i + 1) / k - 1.0, r * 3.8 + 0.7, r * 3.8 + 3.0, 0.05, color="#3b3a38")
    pts = rect(-L, L, -W, W)
    for r in (3.6, 7.4, 11.2):
        g.solid(pts, r, r + 0.4, "t-beton", beton, under=True)
    for a, c, out, n in g.edges(pts):
        s, k = Sisi(g, a, c, out), max(1, round(n / 5.8))
        for i in range(k):  # sudut terakhir milik sisi berikutnya
            t = max(n * i / k, 0.34)
            for h0, h1 in ((-SINK, 3.6), (4.0, 7.4), (7.8, 11.2)):
                s.kotak(t - 0.28, t + 0.28, -0.62, -0.06, h0, h1, beton, "t-beton")
            if t < n * 0.3 and abs(out[1]) > 0.5:
                s.kotak(t - 0.22, t + 0.22, -0.55, -0.12, 11.6, 12.6, beton, "t-beton")
    g.gable(-L + 22, L - 4, -W + 1, W - 1, 11.7, 4.0, 1.15, "t-genteng", "#84403f", "#a8a39a")


def rumah_kaca(M, b):
    """Rumah kaca praktikum: dinding bata plester rendah, rangka baja putih, kaca di dinding dan atap."""
    g = Gedung(M, b)
    L, W = g.L / 2, g.W / 2
    pts = rect(-L, L, -W, W)
    g.solid(g.grown(pts, 0.6), -SINK, 0.1, "t-beton", "#cfcabd")
    for a, c, out, n in g.edges(pts):
        s, k = Sisi(g, a, c, out), round(n / 3.7)
        s.bidang(0, n, -SINK, 1.0, 0, color="#eceae2")
        s.bidang(0, n, 1.0, 2.7, 0, "t-kaca", "#eef6f2")
        for i in range(k + 1):
            t = min(max(n * i / k, 0.08), n - 0.08)
            s.kotak(t - 0.08, t + 0.08, 0, 0.1, 0, 2.8, "#fafbfa")
    g.gable(-L, L, -W, W, 2.8, 2.6, 0.3, "t-kaca", "#f3faf6", "#e9f1ed", "#fafbfa")


def gudang(M, b):
    """Bangunan layanan kecil beratap pelana seng gelap di parkir selatan; dindingnya perkiraan."""
    g = Gedung(M, b)
    g.floor(0.5)
    badan(g, g.poly, b["h"], "#f0eee6", [(0.9, 2.5)], "teknik", 1.5, 3.0)
    g.gable(-g.L / 2, g.L / 2, -g.W / 2, g.W / 2, b["h"], 1.3, 0.5, "t-seng", "#3d464f", "#f0eee6", "#5a636b")


def parkir(M, b, atap="#7f3a52", tepi="#6b3146"):
    """Tempat parkir beratap seng marun, bertiang baja, seperti di halaman Fakultas Kedokteran."""
    g = Gedung(M, b)
    L, W = g.L / 2, g.W / 2
    g.slab([(-L, -W, 2.35), (L, -W, 2.35), (L, W, 2.75), (-L, W, 2.75)], "t-seng", atap, "#d9d5d0", tepi, 0.1)
    k = max(1, round(g.L / 5))
    for i in range(k + 1):
        u = -L + 0.4 + (2 * L - 0.8) * i / k
        g.box(u - 0.07, u + 0.07, W - 1.0, W - 0.86, -SINK, 2.62, color="#b9bfc2")
        g.box(u - 0.07, u + 0.07, -W + 0.6, -W + 0.74, -SINK, 2.3, color="#b9bfc2")


def dak(M, b):
    """Bangunan layanan beratap dak: rumah pompa, rumah pembangkit, pos jaga."""
    g = Gedung(M, b)
    h = b["h"]
    g.floor(0.9)
    badan(g, g.poly, h, "#f0eee6", [(0.9, min(h - 0.7, 2.5))], "teknik", 1.5, 3.0)
    g.flat_roof(g.grown(g.poly, 0.35), h, 0.35, "#d6d3c8")


def layanan(M, b):
    """Bangunan layanan di selatan parkir timur auditorium (citra satelit): dua lantai beratap dak, dengan halaman terbuka berangka beton
    di utaranya. Tingginya dari panjang bayangan dibanding auditorium; dinding dan jendelanya perkiraan."""
    g = Gedung(M, b)  # u = arah utara-selatan
    L, W, h, s = g.L / 2, g.W / 2, b["h"], -math.copysign(1, g.uz)  # s * u menuju utara
    isi = rect(*sorted((-s * L, s * (L - 5))), -W, W)
    g.floor(0.9)
    badan(g, isi, h, "#f0eee6", [(0.9, 2.5), (4.7, 6.3)], "teknik", 1.5, 3.0)
    g.flat_roof(g.grown(isi, 0.35), h, 0.35, "#d6d3c8")
    for k in range(5):
        v = (W - 0.25) * (k / 2 - 1)
        g.box(*sorted((s * (L - 0.6), s * (L - 0.2))), v - 0.2, v + 0.2, -SINK, h - 1.0, color="#dcd9cf")
        g.box(*sorted((s * (L - 5), s * (L - 0.9))), v - 0.15, v + 0.15, h - 0.95, h - 0.65, color="#dcd9cf")
    g.box(*sorted((s * (L - 0.9), s * L)), -W, W, h - 1.0, h - 0.6, color="#dcd9cf")


def pelana_merah(M, b):
    """Bangunan beratap pelana merah yang menempel di `layanan` (citra satelit): atapnya berhenti di dinding tetangganya, dan lereng
    utaranya memanjang di bagian barat yang bebas. Dinding dan bukaannya perkiraan."""
    g = Gedung(M, b)
    k = math.copysign(1, g.ux)  # e ke timur, s ke selatan
    q = [(k * u, k * v) for u, v in g.poly]
    es, ss = sorted({round(e, 1) for e, _ in q}), sorted({round(s, 1) for _, s in q})
    (e0, e1, e2), (s0, s1, s2) = (es[0], es[1], es[-1]), (ss[0], ss[1], ss[-1])  # (e1, s1) = sudut bangunan tetangga
    nok = s2 - 3.15
    top = lambda s, turun=0.0: 5.5 - 0.3 * abs(s - nok) - turun
    P = lambda e, s, h: (k * e, k * s, h)
    g.floor(0.7, step=1)
    for a, c, out, n in g.edges(q):
        potong = [a, (a[0], nok), c] if (a[1] - nok) * (c[1] - nok) < 0 else [a, c]
        for p, r in zip(potong, potong[1:]):
            g.quad([P(*p, -SINK), P(*r, -SINK), P(*r, top(r[1], 0.1)), P(*p, top(p[1], 0.1))], "t-plester", "#f0eee6", (k * out[0], k * out[1], 0))
        if n > 6 and (out[1] > 0.5 or abs(out[0]) > 0.5):  # sisi yang tidak menempel
            A, C, O = (k * a[0], k * a[1]), (k * c[0], k * c[1]), (k * out[0], k * out[1])
            if out[0] < -0.5:  # pintu menghadap jalan
                g.opening(A, C, O, n / 2 - 1.3, 2.6, 0.18, 2.9, "pintu")
            else:
                g.windows(A, C, O, [(0.95, 2.5)], "teknik", 1.5, 3.0)
    for lereng_ in ([(e0 - 0.5, s2 + 0.5), (e2 + 0.5, s2 + 0.5), (e2 + 0.5, nok), (e0 - 0.5, nok)],
                    [(e1, s1 - 0.1), (e2 + 0.5, s1 - 0.1), (e2 + 0.5, nok), (e1, nok)],
                    [(e0 - 0.5, s0 - 0.5), (e1 + 0.1, s0 - 0.5), (e1 + 0.1, nok), (e0 - 0.5, nok)]):
        g.slab([P(e, s, top(s)) for e, s in lereng_], "t-seng", "#9c3c50", edge="#d9cfc4", thick=0.14)


def lapangan(M, b):
    """Lapangan voli di barat asrama: hijau 18 x 9 m bertepi merah, ukurannya dari citra satelit; net dan tiangnya perkiraan."""
    g = Gedung(M, b)  # denah bloknya net: u sepanjang net, v sepanjang lapangan
    g.box(-6.8, 6.8, -12.8, 12.8, -SINK, 0.07, "t-beton", "#c4705c")
    g.box(-4.5, 4.5, -9, 9, 0.0, 0.12, "t-beton", "#4f9a63")
    garis = [(-4.5, 4.5, v - 0.05, v + 0.05) for v in (-8.95, -3, 0, 3, 8.95)] + [(u - 0.05, u + 0.05, -9, 9) for u in (-4.45, 4.45)]
    for q in garis:
        g.quad([(u, v, 0.16) for u, v in rect(*q)], "t-plester", "#f4f4ee", (0, 0, 1))
    for u in (-5, 5):
        g.column(u, 0, 0.06, -SINK, 2.45, "#3c5a8c", seg=8)
    for h0, h1, mat, c in ((1.45, 2.36, "t-kisi", "#7d8488"), (2.4, 2.47, "t-plester", "#f7f7f4")):
        for s in (-1, 1):
            g.wall((-5, 0), (5, 0), h0, h1, mat, c, (0, s), 0.02)


ARAH = {"fkip-lama": dict(), "pertanian-a": dict(turn=2, gaya="A"), "pertanian-b": dict(turn=2, gaya="B")}


def lokasi(M, l):
    """Semua gedung satu lokasi dari assets/scene-reuleut.json."""
    blocks, id = [b for b in l["blocks"] if b["h"] > 0], l["id"]
    if id in ARAH:
        for b in blocks:
            lama(M, b, **ARAH[id])
    elif id in ("gerbang-reuleut", "klinik"):
        {"gerbang-reuleut": gerbang, "klinik": klinik}[id](M, blocks)
    else:
        KHUSUS[id](M, blocks[0])


KHUSUS = {
    "tugu": tugu, "aula-sultan": aula_sultan, "kantor-pusat": kantor_pusat, "auditorium": auditorium, "rektorat-reuleut": rektorat,
    "masjid": masjid, "fkip": fkip, "fakultas-kedokteran": kedokteran, "informatika-reuleut": informatika,
    "gku-d": lambda M, b: gedung.gku(M, b, 2, "D", "#eef2f5"), "fakultas-pertanian": pertanian, "lab-pertanian": lab_pertanian,
    "psikologi-lama": psikologi_lama, "psikologi": prodi_baru, "taman-kita": taman_kita, "asrama": asrama, "lapangan-reuleut": lapangan,
}


def lain(M, b):
    """Bangunan tanpa nama di Reuleut, menurut gaya yang dicatat di data/campus.ts."""
    luas = gedung.area([tuple(p) for p in b["pts"]])
    if b["style"] == "modern" and luas > 1000:
        rangka(M, b)
    elif b["style"] == "modern" and b["h"] > 6:
        layanan(M, b)
    elif b["style"] == "gelap" and b["h"] < 3:  # atap parkir di barat rektorat
        parkir(M, b, "#38414a", "#2f373f")
    elif b["style"] == "gelap" and b["h"] < 5:
        gudang(M, b)
    elif b["style"] == "gelap":  # balai beratap seng abu di utara aula; dindingnya perkiraan
        gedung.balai(M, b, 7.0, "#ece9df", "#b9b6aa", "#a9b0b6")
    else:
        {"lama": lama, "kaca": rumah_kaca, "kanopi": parkir, "baru": besar, "modern": dak, "merah": pelana_merah}.get(b["style"], gedung.lain)(M, b)
