# Gedung Kampus Bukit Indah: geometri, koordinat tekstur, dan warna tiap gedung mengikuti foto lapangan 2023-2026
# (foto udara di public/images/kampus, situs fakultas, dan citra satelit). Dipakai render-maket.py untuk maket dan
# untuk public/models/kampus.glb, jadi gambar beranda, tur, dan peta memakai model yang sama.
#
# Koordinat data: x timur, z selatan, meter. Blender: (x, -z, tinggi). Di dalam satu gedung dipakai (u, v, h):
# u sepanjang sumbu panjang denah, v sumbu pendek, h di atas lantai dasar.
import json, math, os

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

SINK = 3.0  # dinding diteruskan ke bawah supaya tidak melayang di tanah miring
TILE = {  # lebar dan tinggi satu ubin tekstur (m), sama dengan TILES di tekstur.py
    "plester": (4, 4), "seng": (3.2, 3.2), "genteng": (2.4, 2.4), "beton": (12, 12), "kisi": (2.4, 2.4),
    "kayu": (2.4, 2.4), "bata": (2.4, 2.4), "kaca": (4.8, 4.8), "jaring": (0.6, 0.6), "kanstin": (1, 1), "lantai": (12, 12),
}
CELL = {"rumah": (0, 0.5), "teknik": (0.5, 0.5), "bilah": (0, 0), "pintu": (0.5, 0)}  # pojok kiri bawah di bukaan.png
WHITE = "#f3f3ee"
LAMBANG = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../assets/lambang.json")))  # dari lambang.py


def rgb(h, a=1.0):
    c = [int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return (*((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c), a)


# ---------- Denah ----------
def frame(pts):
    """Persegi panjang terkecil yang memuat denah: pusat, sumbu panjang (ux, uz), panjang, lebar."""
    best = None
    for (ax, az), (bx, bz) in zip(pts, pts[1:] + pts[:1]):
        n = math.hypot(bx - ax, bz - az)
        if n < 1e-6:
            continue
        ux, uz = (bx - ax) / n, (bz - az) / n
        us, vs = [x * ux + z * uz for x, z in pts], [-x * uz + z * ux for x, z in pts]
        L, W = max(us) - min(us), max(vs) - min(vs)
        if best is None or L * W < best[-1]:
            mu, mv = (max(us) + min(us)) / 2, (max(vs) + min(vs)) / 2
            best = (mu * ux - mv * uz, mu * uz + mv * ux, ux, uz, L, W, L * W)
    cx, cz, ux, uz, L, W, _ = best
    return (cx, cz, ux, uz, L, W) if L >= W else (cx, cz, -uz, ux, W, L)


def ccw(pts):
    a = sum(ax * bz - bx * az for (ax, az), (bx, bz) in zip(pts, pts[1:] + pts[:1]))
    return pts if a < 0 else pts[::-1]  # z ke selatan, jadi luas negatif = berlawanan jarum jam di Blender


def area(pts):
    return abs(sum(ax * bz - bx * az for (ax, az), (bx, bz) in zip(pts, pts[1:] + pts[:1]))) / 2


def rect(u0, u1, v0, v1):
    return [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]


# ---------- Jaring ----------
class Mesh:
    """Kumpulan muka dengan bahan, warna, dan koordinat tekstur; digabung menjadi satu objek."""

    def __init__(self):
        self.v, self.f, self.m, self.mats, self.uv, self.c = [], [], [], [], [], []

    def slot(self, name):
        if name not in self.mats:
            self.mats.append(name)
        return self.mats.index(name)

    def face(self, co, mat, color="#ffffff", uv=None, out=None, along=None):
        """`out`: arah luar, urutan titik dibalik bila perlu. `along`: arah mendatar tekstur untuk bidang datar."""
        co = [Vector(p) for p in co]
        n = Vector((0, 0, 0))
        for a, b in zip(co, co[1:] + co[:1]):  # normal Newell, aman untuk poligon cekung
            n += Vector(((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y)))
        if n.length < 1e-9:
            return
        n.normalize()
        if out is not None and n.dot(Vector(out)) < 0:
            co, n, uv = co[::-1], -n, uv and uv[::-1]
        if uv is None:
            w, h = TILE.get(mat[2:], (1, 1)) if mat.startswith("t-") else (1, 1)
            e = Vector((0, 0, 1)).cross(n) if abs(n.z) < 0.995 else Vector(along or (1, 0, 0))
            e.normalize()
            g = n.cross(e)
            uv = [(p.dot(e) / w, p.dot(g) / h) for p in co]
            u0, v0 = (math.floor(min(q[k] for q in uv)) for k in (0, 1))  # buang ubin utuh: angka kecil lebih presisi
            uv = [(u - u0, v - v0) for u, v in uv]
        k = len(self.v)
        self.v += [tuple(p) for p in co]
        self.f.append(tuple(range(k, k + len(co))))
        self.m.append(self.slot(mat))
        self.uv += uv
        self.c += [rgb(color)] * len(co)

    def prism(self, pts, y0, y1, mat, top=None, color="#ffffff", top_color=None):
        pts = ccw([tuple(p) for p in pts])
        P = lambda p, y: (p[0], -p[1], y)
        for a, b in zip(pts, pts[1:] + pts[:1]):
            self.face([P(a, y0), P(b, y0), P(b, y1), P(a, y1)], mat, color)
        self.face([P(p, y1) for p in pts], top or mat, top_color or color)
        self.face([P(p, y0) for p in pts[::-1]], mat, color)

    def build(self, name, coll, materials):
        me = bpy.data.meshes.new(name)
        me.from_pydata(self.v, [], self.f)
        me.polygons.foreach_set("material_index", self.m)
        for s in self.mats:
            me.materials.append(materials[s])
        uv = me.uv_layers.new(name="UVMap")
        uv.data.foreach_set("uv", [k for p in self.uv for k in p])
        col = me.color_attributes.new("warna", "FLOAT_COLOR", "CORNER")
        col.data.foreach_set("color", [k for p in self.c for k in p])
        me.color_attributes.active_color = col
        me.update()
        o = bpy.data.objects.new(name, me)
        coll.objects.link(o)
        return o


def overlaps(M, gap=0.035, area_min=0.01):
    """Pasangan muka yang bisa berkedip (z-fighting): searah, terpisah < `gap` m, bertumpuk, rupanya berbeda, dan terlihat dari luar."""
    tris, planes, tree = [], {}, BVHTree.FromPolygons(M.v, M.f)
    for k, f in enumerate(M.f):
        co = [Vector(M.v[i]) for i in f]
        for t in tessellate_polygon([co]):
            p = [co[i] if isinstance(i, int) else i for i in t]
            n = (p[1] - p[0]).cross(p[2] - p[0])
            if n.length < 1e-6:
                continue
            n.normalize()
            out = Vector((0, 0, 0))
            for a, b in zip(co, co[1:] + co[:1]):
                out += a.cross(b)
            n = n if n.dot(out) > 0 else -n
            box = [(min(q[i] for q in p) - 0.06, max(q[i] for q in p) + 0.06) for i in range(3)]
            tris.append((k, p, n, n.dot(p[0]), box))
    for t, (_, p, n, d, _) in enumerate(tris):
        for key in {tuple(round(c * 40 + s) for c in n) for s in (-0.25, 0.25)}:
            planes.setdefault(key, []).append((d, t))
    seen, found = set(), []
    for group in planes.values():
        group.sort()
        for i, (d0, a) in enumerate(group):
            for d1, b in group[i + 1 :]:
                if d1 - d0 > gap + 0.02:
                    break
                if any(p[0] > q[1] or q[0] > p[1] for p, q in zip(tris[a][4], tris[b][4])):  # berjauhan: petak halaman sebidang ribuan
                    continue
                ka, kb = tris[a][0], tris[b][0]
                if ka == kb or (min(ka, kb), max(ka, kb)) in seen or tris[a][2].dot(tris[b][2]) < 0.999:
                    continue
                look = lambda k: (M.m[k], M.c[M.f[k][0]])
                mat = M.mats[M.m[ka]]
                # Rupa sama persis: plester polos, atau tekstur yang koordinatnya dari dunia (bidang tidak datar).
                if look(ka) == look(kb) and (mat == "t-plester" or mat not in ("t-bukaan", "t-kaca") and abs(tris[a][2].z) < 0.995):
                    continue
                n, pa, pb = tris[a][2], tris[a][1], tris[b][1]
                e = n.orthogonal().normalized()
                g = n.cross(e)
                flat2 = lambda p: [(q.dot(e), q.dot(g)) for q in p]
                poly = clip(flat2(pa), flat2(pb))
                size = area(poly) if len(poly) > 2 else 0
                if size < area_min:
                    continue
                u, v = (sum(q[k] for q in poly) / len(poly) for k in (0, 1))
                ha, hb = n.dot(pa[0]), n.dot(pb[0])
                w = e * u + g * v + n * (max(ha, hb) + 0.01)
                hit = tree.ray_cast(w, n)[1]
                if abs(ha - hb) < gap and not (hit and hit.dot(n) > 0):  # mengenai punggung muka lain = di dalam gedung
                    seen.add((min(ka, kb), max(ka, kb)))
                    found.append((round(size, 2), round(abs(ha - hb), 3), M.mats[M.m[ka]], M.mats[M.m[kb]], tuple(round(c, 1) for c in w), tuple(round(c, 2) for c in n)))
    return found


def clip(p, q):
    """Irisan dua segitiga di bidang datar (Sutherland-Hodgman)."""
    s = lambda t: sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(t, t[1:] + t[:1]))
    p, q = (p if s(p) > 0 else p[::-1]), (q if s(q) > 0 else q[::-1])
    for a, b in zip(q, q[1:] + q[:1]):
        side = lambda c: (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        out = []
        for c, d in zip(p, p[1:] + p[:1]):
            i, j = side(c), side(d)
            if i >= 0:
                out.append(c)
            if (i >= 0) != (j >= 0):
                out.append((c[0] + (d[0] - c[0]) * i / (i - j), c[1] + (d[1] - c[1]) * i / (i - j)))
        p = out
        if len(p) < 3:
            return []
    return p


class Gedung:
    """Alat gambar satu gedung dalam koordinat (u, v, h)."""

    def __init__(self, M, b, turn=0):
        """`turn`: putar sumbu per 90 derajat; 1 membuat sisi +u menjadi +v, 2 sisi -v, 3 sisi -u."""
        self.M, self.pts, self.y, self.h = M, [tuple(p) for p in b["pts"]], b["y"], b["h"]
        self.cx, self.cz, self.ux, self.uz, self.L, self.W = frame(self.pts)
        for _ in range(turn):
            self.ux, self.uz, self.L, self.W = self.uz, -self.ux, self.W, self.L
        self.poly = [self.local(p) for p in self.pts]

    def local(self, p):
        x, z = p[0] - self.cx, p[1] - self.cz
        return (x * self.ux + z * self.uz, -x * self.uz + z * self.ux)

    def at(self, u, v, h):
        return (self.cx + u * self.ux - v * self.uz, -(self.cz + u * self.uz + v * self.ux), self.y + h)

    def dir(self, u, v, h=0):
        return (u * self.ux - v * self.uz, -(u * self.uz + v * self.ux), h)

    def quad(self, pts, mat, color=WHITE, out=None, uv=None):
        self.M.face([self.at(*p) for p in pts], mat, color, uv, out and self.dir(*out), self.dir(1, 0))

    def wall(self, a, b, h0, h1, mat="t-plester", color=WHITE, out=(0, 0), gap=0.0):
        """Bidang tegak dari a ke b, digeser `gap` m ke luar."""
        a, b = (a[0] + out[0] * gap, a[1] + out[1] * gap), (b[0] + out[0] * gap, b[1] + out[1] * gap)
        self.quad([(*a, h0), (*b, h0), (*b, h1), (*a, h1)], mat, color, (*out, 0))

    def edges(self, pts):
        """Sisi denah lokal beserta arah luarnya dan panjangnya."""
        s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        for a, b in zip(pts, pts[1:] + pts[:1]):
            n = math.hypot(b[0] - a[0], b[1] - a[1])
            if n > 0.05:
                k = math.copysign(1 / n, s)
                yield a, b, ((b[1] - a[1]) * k, -(b[0] - a[0]) * k), n

    def solid(self, pts, h0, h1, mat="t-plester", color=WHITE, top=None, top_color=None, under=False):
        for a, b, out, _ in self.edges(pts):
            self.wall(a, b, h0, h1, mat, color, out)
        self.quad([(*p, h1) for p in pts], top or mat, top_color or color, (0, 0, 1))
        if under:
            self.quad([(*p, h0) for p in pts], mat, color, (0, 0, -1))

    def box(self, u0, u1, v0, v1, h0, h1, mat="t-plester", color=WHITE, top=None, top_color=None):
        self.solid(rect(u0, u1, v0, v1), h0, h1, mat, color, top, top_color, under=h0 > -SINK)

    def ring(self, pts, k, h0, h1, mat="t-plester", color=WHITE):
        """Bingkai setebal k m di tepi denah, menonjol 5 cm dari dinding: parapet, lis, atau teritis."""
        inner, pts = self.grown(pts, -k), self.grown(pts, 0.05)
        for (a, b, out, _), (c, d) in zip(self.edges(pts), zip(inner, inner[1:] + inner[:1])):
            self.wall(a, b, h0, h1, mat, color, out)
            self.wall(c, d, h0, h1, mat, color, (-out[0], -out[1]))
            self.quad([(*a, h1), (*b, h1), (*d, h1), (*c, h1)], mat, color, (0, 0, 1))
            self.quad([(*a, h0), (*b, h0), (*d, h0), (*c, h0)], mat, color, (0, 0, -1))

    @staticmethod
    def _size(pts):
        u, v = [p[0] for p in pts], [p[1] for p in pts]
        return (min(u) + max(u)) / 2, (min(v) + max(v)) / 2, max(u) - min(u), max(v) - min(v)

    @staticmethod
    def grown(pts, k):
        """Geser semua sisi denah k m ke luar; berlaku juga untuk denah bersudut dalam."""
        s, n = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1])), []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            d = math.copysign(math.dist(a, b), s) or 1
            n.append(((b[1] - a[1]) / d, -(b[0] - a[0]) / d))
        out = []
        for (u, v), p, q in zip(pts, n[-1:] + n[:-1], n):
            m = k / max(0.3, 1 + p[0] * q[0] + p[1] * q[1])
            out.append((u + (p[0] + q[0]) * m, v + (p[1] + q[1]) * m))
        return out

    @staticmethod
    def filled(pts, w):
        """Denah tanpa lekuk yang dasarnya lebih sempit dari w m: teritis di kedua sisinya akan saling menembus."""
        s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        turn = lambda p, q, r: ((q[0] - p[0]) * (r[1] - q[1]) - (q[1] - p[1]) * (r[0] - q[0])) * s
        n = len(pts)
        for i in range(n):
            p, q, r, t = (pts[(i + k) % n] for k in range(4))
            if n > 5 and math.dist(q, r) < w and turn(p, q, r) < 0 and turn(q, r, t) < 0:
                return Gedung.filled([x for x in pts if x is not q and x is not r], w)
        return pts

    def skirt(self, pts, k, h0, h1, color, mat="t-plester"):
        """Lis setebal k m yang membungkus denah, lengkap dengan sudut dan bibir atas-bawahnya."""
        wide = self.grown(pts, k)
        for i, (a, b) in enumerate(zip(wide, wide[1:] + wide[:1])):
            c, d = pts[i], pts[(i + 1) % len(pts)]
            if math.dist(a, b) < 0.05:
                continue
            _, _, out, _ = next(self.edges([a, b, d, c]), (0, 0, (0, 0), 0))
            self.wall(a, b, h0, h1, mat, color, out)
            self.quad([(*a, h1), (*b, h1), (*d, h1), (*c, h1)], mat, color, (0, 0, 1))
            if h0 > 0:
                self.quad([(*a, h0), (*b, h0), (*d, h0), (*c, h0)], mat, color, (0, 0, -1))

    # ---------- Bukaan ----------
    def opening(self, a, b, out, t, w, h0, h1, cell, tint="#ffffff", depth=0.12, rim=WHITE):
        """Satu jendela atau pintu dari bukaan.png, menonjol `depth` m dari dinding a→b pada jarak t."""
        n = math.hypot(b[0] - a[0], b[1] - a[1])
        d = ((b[0] - a[0]) / n, (b[1] - a[1]) / n)
        p = lambda s, k: (a[0] + d[0] * s + out[0] * k, a[1] + d[1] * s + out[1] * k)
        cu, cv = CELL[cell]
        uv = [(cu + s * 0.5, cv + r * 0.5) for s, r in ((0.01, 0.01), (0.99, 0.01), (0.99, 0.99), (0.01, 0.99))]
        lo, hi = p(t, depth), p(t + w, depth)
        self.quad([(*lo, h0), (*hi, h0), (*hi, h1), (*lo, h1)], "t-bukaan", tint, (*out, 0), uv)
        if depth > 0.02:
            e0, e1 = p(t, 0), p(t + w, 0)
            self.quad([(*lo, h1), (*hi, h1), (*e1, h1), (*e0, h1)], "t-plester", rim, (0, 0, 1))
            self.quad([(*lo, h0), (*hi, h0), (*e1, h0), (*e0, h0)], "t-plester", rim, (0, 0, -1))
            self.quad([(*lo, h0), (*e0, h0), (*e0, h1), (*lo, h1)], "t-plester", rim, (-d[0], -d[1], 0))
            self.quad([(*hi, h0), (*e1, h0), (*e1, h1), (*hi, h1)], "t-plester", rim, (*d, 0))

    def windows(self, a, b, out, rows, cell, w, step, margin=0.6, **k):
        """Deret jendela berjarak rata di dinding a→b; `rows` = daftar (bawah, atas)."""
        n = math.hypot(b[0] - a[0], b[1] - a[1])
        c = int((n - 2 * margin) // step)
        for i in range(c):
            gap = (n - 2 * margin) / c
            for h0, h1 in rows:
                self.opening(a, b, out, margin + gap * i + (gap - w) / 2, w, h0, h1, cell, **k)

    def arch(self, a, b, out, t, w, h0, h1, color, mat="t-plester", gap=0.1, seg=5):
        """Lengkung runcing khas gedung jurusan: bidang tegak yang ujung atasnya bertemu di satu titik."""
        n = math.hypot(b[0] - a[0], b[1] - a[1])
        d = ((b[0] - a[0]) / n, (b[1] - a[1]) / n)
        p = lambda s, h: (a[0] + d[0] * s + out[0] * gap, a[1] + d[1] * s + out[1] * gap, h)
        curve = [(w * (1 - math.cos(k / seg * math.pi / 3)), h1 - w * (math.sin(math.pi / 3) - math.sin(k / seg * math.pi / 3))) for k in range(seg + 1)]
        left, right = [p(t + x, y) for x, y in curve], [p(t + w - x, y) for x, y in curve[:-1]]
        self.quad([p(t, h0), *left, *right[::-1], p(t + w, h0)], mat, color, (*out, 0))

    def column(self, u, v, r, h0, h1, color=WHITE, mat="t-plester", seg=10):
        c = [(u + math.cos(2 * math.pi * k / seg) * r, v + math.sin(2 * math.pi * k / seg) * r) for k in range(seg)]
        self.solid(c, h0, h1, mat, color)

    def bar(self, a, b, r=0.05, color=WHITE):
        """Batang persegi setebal 2r dari titik a ke b, ke arah mana pun."""
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        e = (d.cross(Vector((0, 0, 1))) if abs(d.z) < 0.99 else Vector((1, 0, 0))).normalized() * r
        g = d.cross(e)
        for m, n in ((e, g), (g, e), (-e, g), (-g, e)):
            self.quad([a + m - n, a + m + n, b + m + n, b + m - n], "t-plester", color, m)
        for p, out in ((a, -d), (b, d)):
            self.quad([p + e + g, p + e - g, p - e - g, p - e + g], "t-plester", color, out)

    def stripe(self, pts, h, w=0.08, color="#f4f4ee", closed=True):
        """Garis cat selebar w m di atas lantai, menyusuri titik-titik (u, v)."""
        n, sides = len(pts), []
        for i, p in enumerate(pts):
            a, b = (pts[i - 1], pts[(i + 1) % n]) if closed else (pts[max(i - 1, 0)], pts[min(i + 1, n - 1)])
            (au, av), (bu, bv) = (((q[0] - o[0]) / (math.dist(o, q) or 1), (q[1] - o[1]) / (math.dist(o, q) or 1)) for o, q in ((a, p), (p, b)))
            k = w / 2 / (1 + au * bu + av * bv)  # di ujung garis terbuka salah satu arahnya nol
            sides.append([(p[0] + s * k * (av + bv), p[1] - s * k * (au + bu), h) for s in (-1, 1)])
        for (a, b), (c, d) in zip(sides, sides[1:] + (sides[:1] if closed else [])):
            self.quad([a, b, d, c], "t-plester", color, (0, 0, 1))

    def tank(self, u, v, h, color="#c8402f"):
        """Tandon air di atap."""
        self.column(u, v, 0.9, h, h + 1.5, color)
        self.column(u, v, 0.35, h + 1.5, h + 1.75, color)

    def facing(self, out):
        """Untuk bidang yang menghadap `out`: arah kanan penonton (lokal), lalu arah kanan dan arah luar di Blender."""
        r, n3 = (-out[1], out[0]), Vector(self.dir(*out))
        if Vector(self.dir(*r)).cross(Vector((0, 0, 1))).dot(n3) < 0:
            r = (-r[0], -r[1])
        return r, Vector(self.dir(*r)), n3

    def letters(self, text, u, v, h, size, out, color, bold=0.0, back=False):
        """Tulisan timbul berpusat di (u, v), kaki baris pertama setinggi h, menghadap `out`; `back` untuk yang berdiri bebas."""
        deep = min(0.06, size * 0.08)  # huruf kecil lebih tipis supaya bayangannya tidak menutupi tulisan
        curve = bpy.data.curves.new("huruf", "FONT")
        curve.body, curve.size, curve.align_x, curve.resolution_u, curve.extrude, curve.offset = text, size, "CENTER", 2, deep, bold * size
        o = bpy.data.objects.new("huruf", curve)
        me = bpy.data.meshes.new_from_object(o)
        _, r3, n3 = self.facing(out)
        base = Vector(self.at(u, v, h)) + n3 * (deep + 0.04)
        for f in me.polygons:
            if back or f.normal.z > -0.5:  # punggung huruf menempel ke dinding
                q = [me.vertices[i].co for i in f.vertices]
                self.M.face([base + r3 * p.x + Vector((0, 0, p.y)) + n3 * p.z for p in q], "t-plester", color, out=r3 * f.normal.x + Vector((0, 0, f.normal.y)) + n3 * f.normal.z)
        bpy.data.objects.remove(o)
        bpy.data.curves.remove(curve)
        bpy.data.meshes.remove(me)

    def emblem(self, u, v, h, size, out, green="#0c9345", gold="#e0a012", dark="#2a2418", petal=None, back=False):
        """Lambang Unimal timbul setinggi `size`, berpusat di (u, v, h), menghadap `out`; `petal` jika kelopaknya tidak seemas lampunya."""
        _, r3, n3 = self.facing(out)
        base = Vector(self.at(u, v, h)) + n3 * 0.04
        P = lambda p, d: base + r3 * (p[0] * size) + Vector((0, 0, p[1] * size)) + n3 * d
        for name, color, d in (("hijau", green, 0.08), ("kelopak", petal or gold, 0.13), ("lampu", gold, 0.13), ("gelap", dark, 0.17)):
            for loops in LAMBANG[name]:
                flat = [p for q in loops for p in q]
                for t in tessellate_polygon([[Vector((*p, 0)) for p in q] for q in loops]):
                    self.M.face([P(flat[i], d) for i in t], "t-plester", color, out=n3)
                    if back and name != "gelap":
                        self.M.face([P(flat[i], 0) for i in t], "t-plester", color, out=-n3)
                if name == "gelap":
                    continue
                s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(loops[0], loops[0][1:] + loops[0][:1]))
                for q in loops:  # sisi tebal; lubang berputar berlawanan, jadi rumus arah luarnya sama
                    for a, b in zip(q, q[1:] + q[:1]):
                        self.M.face([P(a, 0), P(b, 0), P(b, d), P(a, d)], "t-plester", color, out=(r3 * (b[1] - a[1]) + Vector((0, 0, a[0] - b[0]))) * s)

    def panel(self, pts, u, v, h, out, color, thick=0.1, mat="t-plester", back=False):
        """Papan tegak setebal `thick` dari garis tepi (kanan penonton, atas) di sekitar (u, v, h)."""
        _, r3, n3 = self.facing(out)
        P = lambda p, d: Vector(self.at(u, v, h)) + r3 * p[0] + Vector((0, 0, p[1])) + n3 * d
        self.M.face([P(p, thick) for p in pts], mat, color, out=n3)
        if back:
            self.M.face([P(p, 0) for p in pts], mat, color, out=-n3)
        s = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(pts, pts[1:] + pts[:1]))
        for a, b in zip(pts, pts[1:] + pts[:1]):
            self.M.face([P(a, 0), P(b, 0), P(b, thick), P(a, thick)], mat, color, out=(r3 * (b[1] - a[1]) + Vector((0, 0, a[0] - b[0]))) * s)

    # ---------- Atap ----------
    def flat_roof(self, pts, h, parapet=0.7, color="#d9d6cc", edge=WHITE, thick=0.35):
        self.quad([(*p, h) for p in pts], "t-beton", color, (0, 0, 1))
        self.ring(pts, thick, h - 0.3, h + parapet, "t-plester", edge)

    def slab(self, pts, mat, color, under="#d5d8d9", edge=WHITE, thick=0.22):
        """Lembar atap miring dari empat titik (u, v, h) dengan sisi tebal dan langit-langit."""
        low = [(u, v, h - thick) for u, v, h in pts]
        self.quad(pts, mat, color, (0, 0, 1))
        self.quad(low, "t-plester", under, (0, 0, -1))
        c = [sum(p[k] for p in pts) / len(pts) for k in (0, 1)]
        for i in range(len(pts)):
            j = (i + 1) % len(pts)
            m = ((pts[i][0] + pts[j][0]) / 2 - c[0], (pts[i][1] + pts[j][1]) / 2 - c[1], 0)
            self.quad([low[i], low[j], pts[j], pts[i]], "t-plester", edge, m)

    def gable(self, u0, u1, v0, v1, h, rise, over, mat="t-seng", color="#8a4248", wall=WHITE, edge=WHITE, axis="u"):
        """Atap pelana, bubungan sepanjang `axis`; segitiga ujungnya dinding."""
        P = lambda u, v, k: (u, v, k) if axis == "u" else (v, u, k)
        if axis == "v":
            u0, u1, v0, v1 = v0, v1, u0, u1
        m, r = (v0 + v1) / 2, rise * (1 + 2 * over / (v1 - v0))
        lo = h - rise * 2 * over / (v1 - v0)
        for s, v in ((-1, v0 - over), (1, v1 + over)):
            self.slab([P(u0 - over, v, lo), P(u1 + over, v, lo), P(u1 + over, m, lo + r), P(u0 - over, m, lo + r)], mat, color, edge=edge)
        for s, u in ((-1, u0), (1, u1)):
            self.quad([P(u, v0, h - 0.1), P(u, v1, h - 0.1), P(u, m, h + rise - 0.25)], "t-plester", wall, P(s, 0, 0))

    def hip(self, pts, h, rise, over, mat="t-genteng", color="#9c4b3f", edge=WHITE):
        """Atap perisai untuk denah apa pun: tepi denah dipipihkan ke garis bubungan di sumbu panjangnya."""
        base = self.grown(self.filled(pts, 2 * over + 0.2), over)
        cu, cv, L, W = self._size(base)
        k = max(0.0, (L - W) / L) if L >= W else max(0.0, (W - L) / W)
        ridge = lambda p: (cu + (p[0] - cu) * k, cv, h + rise) if L >= W else (cu, cv + (p[1] - cv) * k, h + rise)
        for a, b, out, _ in self.edges(base):
            ta, tb = ridge(a), ridge(b)
            # Menghadap ke luar sisinya, bukan ke atas: di sudut dalam denah berlekuk bidangnya condong melewati tegak.
            self.quad([(*a, h), (*b, h), tb] + ([ta] if math.dist(ta, tb) > 1e-4 else []), mat, color, (*out, 0))
            self.wall(a, b, h - 0.28, h, "t-plester", edge, out)
        self.quad([(*p, h - 0.28) for p in base], "t-plester", "#d8d4c8", (0, 0, -1))

    def barrel(self, u0, u1, v0, v1, h, rise, axis="u", over=(1.2, 1.2), color="#cfd5da", wall=WHITE, edge="#f6f7f7", a0=0.0, a1=1.0, seg=10, thick=0.4):
        """Atap lengkung seng. `axis` = arah bubungan; a0..a1 = bagian busur yang dipakai (0..1)."""
        if axis == "u":
            s0, s1, t0, t1, P = u0 - over[0], u1 + over[0], v0 - over[1], v1 + over[1], lambda s, t, k: (s, t, k)
        else:
            s0, s1, t0, t1, P = v0 - over[1], v1 + over[1], u0 - over[0], u1 + over[0], lambda s, t, k: (t, s, k)
        curve, length = [], 0.0
        for i in range(seg + 1):
            q = i / seg
            t, k = t0 + (t1 - t0) * q, h + rise * math.sin(math.pi * (a0 + (a1 - a0) * q))
            length += math.dist((t, k), curve[-1][:2]) if curve else 0
            curve.append((t, k, length))
        w, tall = TILE["seng"]
        for (ta, ka, la), (tb, kb, lb) in zip(curve, curve[1:]):
            up = [P(s0, ta, ka), P(s1, ta, ka), P(s1, tb, kb), P(s0, tb, kb)]
            self.quad(up, "t-seng", color, (0, 0, 1), [(s0 / w, la / tall), (s1 / w, la / tall), (s1 / w, lb / tall), (s0 / w, lb / tall)])
            self.quad([(u, v, k - thick) for u, v, k in up], "t-plester", "#dfe2e3", (0, 0, -1))
            for s, d in ((s0, -1), (s1, 1)):  # lis ujung mengikuti lengkung
                self.quad([P(s, ta, ka - thick), P(s, tb, kb - thick), P(s, tb, kb), P(s, ta, ka)], "t-plester", edge, P(d, 0, 0))
        for (t, k, _), d in ((curve[0], -1), (curve[-1], 1)):
            self.quad([P(s0, t, k - thick), P(s1, t, k - thick), P(s1, t, k), P(s0, t, k)], "t-plester", edge, P(0, d, 0))
        # Dinding ujung sampai ke lengkung.
        i0, i1, w0, w1 = (u0, u1, v0, v1) if axis == "u" else (v0, v1, u0, u1)
        height = lambda t: h + rise * math.sin(math.pi * (a0 + (a1 - a0) * (t - t0) / (t1 - t0))) - thick
        ts = [w0 + (w1 - w0) * i / seg for i in range(seg + 1)]
        for s, d in ((i0, -1), (i1, 1)):
            self.quad([P(s, w0, h - 1.2), P(s, w1, h - 1.2), *[P(s, t, height(t)) for t in ts[::-1]]], "t-plester", wall, P(d, 0, 0))
        for t, d in ((w0, -1), (w1, 1)):
            if height(t) > h - 1.2:
                self.quad([P(i0, t, h - 1.2), P(i1, t, h - 1.2), P(i1, t, height(t)), P(i0, t, height(t))], "t-plester", wall, P(0, d, 0))

    def floor(self, k=2.0, color="#cfcabd", step=0):
        """Pelataran beton di sekeliling gedung. `step` menaikkannya 4 cm per tingkat bila pelataran beberapa blok bertumpuk."""
        self.solid(self.grown(self.poly, k), -SINK, 0.14 + step * 0.04, "t-beton", color)

    def base(self, pts, h, color=WHITE, mat="t-plester", plinth="#8f8f8a"):
        """Badan gedung: dinding polos dari bawah tanah sampai h, dengan lis kaki."""
        for a, b, out, n in self.edges(pts):
            self.wall(a, b, -SINK, h, mat, color, out)
        if plinth:
            self.skirt(pts, 0.06, -SINK, 0.5, plinth)


# ---------- Rumah dan bangunan lama ----------
HOUSE = [  # dinding, lis; kuning-hijau paling banyak di foto udara
    ("#eab13f", "#3f9f63"), ("#ecb94e", "#46a56a"), ("#e6a937", "#3b9a62"), ("#f0e2b4", "#4a9d6b"),
]
ROOFS = ["#8f4640", "#99504a", "#a65a4c", "#85423f"]


def rumah(M, b, wall=None, trim=None, roof=None, h=3.4):
    """Rumah dinas era ExxonMobil: satu lantai, dinding kuning, lis hijau, genteng merah marun."""
    g = Gedung(M, b)
    k = int(abs(g.cx * 7.3 + g.cz * 3.1))  # acak tetap per rumah
    wall, trim = wall or HOUSE[k % len(HOUSE)][0], trim or HOUSE[k % len(HOUSE)][1]
    g.floor(0.9, step=k % 3)
    g.base(g.poly, h, wall, plinth=None)
    g.skirt(g.poly, 0.06, -SINK, 0.75, trim)
    g.skirt(g.poly, 0.06, h - 0.35, h - 0.05, trim)
    for i, (a, b2, out, n) in enumerate(g.edges(g.poly)):
        if n > 9 and i % 3 == 0:  # serambi tengah hijau, sayap kuning
            d = ((b2[0] - a[0]) / n, (b2[1] - a[1]) / n)
            c = [(a[0] + d[0] * (n / 2 + k), a[1] + d[1] * (n / 2 + k)) for k in (-1.9, 1.9)]
            g.wall(*c, 0.75, h - 0.35, "t-plester", trim, out, 0.05)
            g.opening(a, b2, out, n / 2 - 0.6, 1.2, 0.14, 2.3, "pintu", "#e9e4d6")
            for t in (0.6, n / 2 + 0.9):
                if n / 2 - 1.8 > 1.7:
                    g.opening(a, b2, out, t + (n / 2 - 1.8 - 2) / 2 + 0.2, 2.0, 0.95, 2.45, "rumah")
        else:
            g.windows(a, b2, out, [(0.95, 2.45)], "rumah", 1.9, 3.2)
    g.hip(g.poly, h, min(3.0, g.W * 0.2), 0.8, "t-genteng", roof or ROOFS[k % len(ROOFS)])


def balai(M, b, h=6.4, wall="#efe6cb", trim="#c9b88c", roof="#8c4543"):
    """Bangunan besar lama beratap merah: dua baris jendela dan kolom tipis."""
    g = Gedung(M, b)
    g.floor(1.2)
    g.base(g.poly, h, wall)
    g.skirt(g.poly, 0.06, h * 0.5 - 0.15, h * 0.5 + 0.15, trim)
    for a, c, out, n in g.edges(g.poly):
        g.windows(a, c, out, [(1.0, 2.5), (h * 0.5 + 0.7, h * 0.5 + 2.1)], "rumah", 1.9, 3.4)
    g.hip(g.poly, h, min(3.4, g.W * 0.2), 1.0, "t-genteng", roof)


# ---------- Gedung jurusan Teknik ----------
def jurusan(M, b, entry, column, wall=WHITE, roof="#7f3f44", top="#e9edf0", name=None, board=None):
    """Gedung jurusan: kolom berwarna, lantai atas putih, kanopi seng, gerbang berlengkung runcing di sisi +v."""
    g = Gedung(M, b)
    f = max(v for _, v in g.poly)  # muka gerbang
    bump = sorted(u for u, v in g.poly if v > f - 0.6)
    e0, e1 = bump[0], bump[-1]
    v0, v1 = min(v for _, v in g.poly), sorted(v for _, v in g.poly if v < f - 1)[-1]
    u0, u1 = min(u for u, _ in g.poly), max(u for u, _ in g.poly)
    body = rect(u0, u1, v0, v1)
    g.floor(2.0)
    g.base(body, 7.4, wall)
    g.solid(g.grown(body, 0.25), 7.4, 7.7, "t-plester", WHITE, under=True)
    g.skirt(body, 0.06, 3.45, 4.05, WHITE)
    for a, c, out, n in g.edges(body):
        g.wall(a, c, 7.7, 10.4, "t-seng", top, out)  # lantai atas berlapis papan seng putih
        k = max(1, round(n / 4.6))
        for i in range(k + 1):
            t = n * i / k
            q = (a[0] + (c[0] - a[0]) * t / n, a[1] + (c[1] - a[1]) * t / n)
            w = (abs(out[1]) * 0.35 + 0.28, abs(out[0]) * 0.35 + 0.28)
            g.box(q[0] - w[0], q[0] + w[0], q[1] - w[1], q[1] + w[1], -SINK, 7.4, color=column)
            if i < k:
                s = t + 0.55
                g.opening(a, c, out, s, n / k - 1.1, 1.1, 3.0, "teknik")
                g.opening(a, c, out, s, n / k - 1.1, 4.5, 6.5, "teknik")
                g.opening(a, c, out, s, n / k - 1.1, 8.5, 9.8, "teknik")
    # Teritis seng abu-abu yang mencuat ke atas, ditopang batang miring.
    m = 2.4
    for v, s in ((v0, -1), (v1, 1)):
        g.slab([(u0 - m, v + s * m, 11.1), (u1 + m, v + s * m, 11.1), (u1 + m, v - s * 0.4, 10.45), (u0 - m, v - s * 0.4, 10.45)], "t-seng", "#9aa1a6", "#8d9499", "#7d848a", 0.14)
        for i in range(int((u1 - u0) // 4.6) + 1):
            u = u0 + 1 + i * 4.6
            g.slab([(u, v + s * 0.1, 8.6), (u + 0.1, v + s * 0.1, 8.6), (u + 0.1, v + s * m * 0.8, 10.95), (u, v + s * m * 0.8, 10.95)], "t-plester", "#6d747a", "#6d747a", "#6d747a", 0.1)
    g.gable(u0, u1, v0, v1, 10.5, 3.2, 0.5, "t-seng", roof, top, "#b9bdc0")
    # Gerbang.
    g.box(e0, e1, v1 - 2, f, -SINK, 10.0, color=entry, top="t-beton", top_color="#c9c6bd")
    g.ring(rect(e0 - 0.15, e1 + 0.15, v1 - 2, f + 0.15), 0.4, 9.7, 10.3, color=WHITE)
    a, c, w = (e0, f), (e1, f), (e1 - e0)
    for i in range(3):
        t = w / 2 + (i - 1) * 3.6 - 1.4
        g.arch(a, c, (0, 1), t - 0.18, 3.16, 4.2, 8.4, WHITE, gap=0.06)
        g.arch(a, c, (0, 1), t, 2.8, 4.35, 8.2, "#2b3a42", gap=0.12)
        g.opening(a, c, (0, 1), t, 2.8, 0.14, 3.0, "pintu")
    g.slab([(-6 + (e0 + e1) / 2, f, 4.1), (6 + (e0 + e1) / 2, f, 4.1), (6 + (e0 + e1) / 2, f + 6.5, 3.7), (-6 + (e0 + e1) / 2, f + 6.5, 3.7)], "t-seng", "#4d5257", "#5b6065", "#3a3e42", 0.25)
    for i in range(4):
        u = (e0 + e1) / 2 - 5.2 + i * 10.4 / 3
        g.box(u - 0.3, u + 0.3, f + 5.4, f + 6.0, -SINK, 3.5, color=column)
    if name:
        g.letters(name, (e0 + e1) / 2, f, 8.6, 0.95, (0, 1), "#c8322b")
    if board:  # papan putih berkaki di samping gerbang: (tulisan, -1 kiri atau 1 kanan penonton)
        text, s = board
        r, _, _ = g.facing((0, 1))
        u, v = (e0 + e1) / 2 + s * r[0] * ((e1 - e0) / 2 + 2.2), f + 1.6
        for k in (-1.3, 1.3):
            g.box(u + k - 0.05, u + k + 0.05, v - 0.12, v - 0.02, -SINK, 2.6, color="#d9dcdd")
        g.panel(rect(-1.5, 1.5, 0, 1.4), u, v, 1.1, (0, 1), "#fafbfb", 0.08, back=True)
        g.panel(rect(-1.5, 1.5, 0, 0.07), u, v, 2.05, (0, 1), "#1f4e9c", 0.13)
        g.letters("FAKULTAS TEKNIK", u, v + 0.06, 2.22, 0.22, (0, 1), "#1d2a3c")
        g.letters("JURUSAN", u, v + 0.06, 1.7, 0.27, (0, 1), "#1f4e9c", 0.02)
        g.letters(text, u, v + 0.06, 1.33, 0.3, (0, 1), "#1f4e9c", 0.02)


# ---------- Gedung baru ----------
def gku(M, b, turn=0, tanda="C", roof="#a9b6c4"):
    """Gedung Kuliah Umum C dan D: atap lengkung, menara kerawang di sudut, kanopi putih di muka (+v)."""
    g = Gedung(M, b, turn)
    L, W = g.L / 2, g.W / 2
    g.floor(2.6)
    body = rect(-L + 4.5, L - 4.5, -W + 0.8, W - 0.8)
    g.base(body, 11.6, "#eceff0")
    for a, c, out, n in g.edges(body):
        if abs(out[1]) < 0.5:
            continue
        k = 8
        for i in range(k + 1):
            u = a[0] + (c[0] - a[0]) * i / k
            g.box(u - 0.25, u + 0.25, min(a[1], a[1] + out[1] * 0.7), max(a[1], a[1] + out[1] * 0.7), -SINK, 10.0, color="#f4f6f6")
            if i < k:
                s = n * i / k + 0.35
                for r in (0, 3.6, 7.0):
                    g.opening(a, c, out, s, n / k - 0.7, r + 1.1, r + 2.8, "teknik", "#dfeaf0")
                for r in (3.4, 6.8):  # sirip datar di depan jendela
                    g.quad([(a[0] + (c[0] - a[0]) * i / k, a[1] + out[1] * 0.55, r), (a[0] + (c[0] - a[0]) * (i + 1) / k, a[1] + out[1] * 0.55, r),
                            (a[0] + (c[0] - a[0]) * (i + 1) / k, a[1] + out[1] * 0.55, r + 0.9), (a[0] + (c[0] - a[0]) * i / k, a[1] + out[1] * 0.55, r + 0.9)], "t-seng", "#e4e8ea", (0, out[1], 0))
        g.wall(a, c, 10.1, 11.6, "t-kaca", "#7fa9cc", out, 0.05)
    for s in (-1, 1):  # menara sudut berkerawang dengan bidang biru
        u0, u1 = sorted((s * L, s * (L - 5.2)))
        g.box(u0, u1, -W, W, -SINK, 9.6, color="#f1f3f3", top="t-beton", top_color="#d8d4c9")
        g.ring(rect(u0, u1, -W, W), 0.3, 9.4, 10.3)
        for v in (-1, 1):
            g.wall((u0 + 0.4, v * W), (u1 - 0.4, v * W), 0.8, 9.0, "t-kisi", "#ffffff", (0, v), 0.12)
        e = s * L
        for v0, v1, m, c in ((-W + 0.4, -W + 6.4, "t-kisi", "#ffffff"), (W - 6.4, W - 0.4, "t-kisi", "#ffffff"), (-W + 6.8, W - 6.8, "t-plester", "#3d8fb5")):
            g.wall((e, v0), (e, v1), 0.8 if m == "t-kisi" else 4.6, 9.0, m, c, (s, 0), 0.12)
        g.windows((e, -W + 6.8), (e, W - 6.8), (s, 0), [(1.2, 3.0), (5.2, 6.4), (7.3, 8.5)], "teknik", 1.3, 2.0, 0.3, depth=0.2)
    # Menara tengah berkerawang di muka.
    g.box(-4, 4, W - 1, W + 0.9, 3.2, 12.4)
    g.wall((-3.6, W + 0.9), (3.6, W + 0.9), 3.6, 12.0, "t-kisi", "#ffffff", (0, 1), 0.06)
    if tanda == "C":
        g.wall((-2.2, W + 0.9), (2.2, W + 0.9), 7.6, 10.4, "t-plester", "#f7f8f8", (0, 1), 0.12)
        g.letters("GKU C", 0, W + 1.0, 8.5, 1.3, (0, 1), "#2f7fa8")
    else:  # di Reuleut: lambang, GKU, lalu hurufnya sendiri di baris bawah
        g.wall((-1.9, W + 0.9), (1.9, W + 0.9), 6.3, 11.6, "t-plester", "#f7f8f8", (0, 1), 0.12)
        g.emblem(0, W + 1.0, 10.6, 1.5, (0, 1))
        g.letters("GKU", 0, W + 1.0, 8.6, 1.05, (0, 1), "#3a3d40")
        g.letters(tanda, 0, W + 1.0, 6.7, 1.6, (0, 1), "#3a3d40")
    for u0, u1, d, h in ((-L + 5.5, -4.6, 5.0, 4.3), (4.6, L - 5.5, 5.0, 4.3), (-4.4, 4.4, 7.6, 4.9)):
        g.slab([(u0, W - 0.6, h + 0.5), (u1, W - 0.6, h + 0.5), (u1, W + d, h - 1.0), (u0, W + d, h - 1.0)], "t-seng", "#f1f4f5", "#dfe5e8", "#ffffff", 0.35)
        for u in (u0 + 0.6, u1 - 0.6):
            g.column(u, W + d - 1.0, 0.2, -SINK, h - 1.1, "#dfe3e5", seg=8)
    g.barrel(-L + 3.4, L - 3.4, -W + 0.8, W - 0.8, 11.6, 2.3, "u", (1.2, 1.9), roof, "#eceff0")


def pustaka_utara(M, b):
    """Perpustakaan: dak beton, atap lengkung gelap di tengah, muka kaca melengkung berlis jingga di ujung timur (+u)."""
    g = Gedung(M, b)
    L, W = g.L / 2, g.W / 2
    g.floor(2.2)
    west, mid = rect(-L, -9, -W, W), rect(-9, 13, -W, W)
    g.base(west, 9.2)
    g.flat_roof(west, 9.2, 0.6)
    g.ring(g.grown(west, 0.5), 0.45, 8.5, 8.9, color="#f0a32a")
    kerawang(g, (-L, W), (-9, W), (0, 1), 9)
    kerawang(g, (-L, -W), (-9, -W), (0, -1), 9)
    kerawang(g, (-L, -W), (-L, W), (-1, 0), 9)
    g.base(mid, 10.2)
    g.barrel(-9, 13, -W, W, 10.4, 3.4, "u", (0.3, 0.8), "#3c3b3f", WHITE, "#4a494d")
    for v in (-1, 1):
        g.windows((-9, v * W), (13, v * W), (0, v), [(1.1, 3.0), (5.2, 7.4)], "teknik", 2.8, 3.6)
    # Setengah lonjong berkaca.
    arc = [(15 + math.cos(t) * (L - 15), math.sin(t) * W) for t in (math.pi * (k / 14 - 0.5) for k in range(15))]
    pts = [(13, -W), *arc, (13, W)]
    g.base(pts, 1.0)
    run = 0.0
    for a, c, out, n in g.edges(pts):
        if out[0] < -0.9:
            continue
        uv = [(run / 4.8, 0.2), ((run + n) / 4.8, 0.2), ((run + n) / 4.8, 1.87), (run / 4.8, 1.87)]
        g.quad([(*a, 1.0), (*c, 1.0), (*c, 9.0), (*a, 9.0)], "t-kaca", "#ffffff", (*out, 0), uv)
        run += n
    g.solid(g.grown(pts, 0.7), 9.0, 10.8, color="#f0a02a", top="t-beton", top_color="#d8d5ca", under=True)
    # Menara nama cokelat tua dan blok jingga di sudut timur laut; hurufnya bertumpuk dari atas ke bawah.
    g.box(L - 9.5, L - 1.8, -W, -W + 3.0, -SINK, 11.2, color="#f0a02a")
    t0, t1, face, ink = -W + 1.8, -W + 7.2, L - 0.2, "#c3cfdb"
    g.box(L - 3.6, face, t0, t1, -SINK, 13.8, color="#6a6063")
    mid_v, (_, r), out = (t0 + t1) / 2, g.facing((1, 0))[0], (1, 0)
    g.panel([(0, -1.35), (0.95, -0.7), (1.15, 0.75), (0, 1.3), (-1.15, 0.75), (-0.95, -0.7)], face, mid_v, 12.0, out, "#1f78ab")
    g.emblem(face + 0.1, mid_v, 12.0, 1.7, out)
    for text, x, h in (("PERPUSTAKAAN", -1.8, 9.9), ("DAN", -0.6, 7.5), ("PUSAT KEGIATAN", 0.6, 9.9), ("MAHASISWA", 1.8, 9.0)):
        g.letters("\n".join(text), face, mid_v + x * r, h, 0.52, out, ink, 0.02)
    g.letters("UNIVERSITAS", face, mid_v, 2.1, 0.5, out, ink, 0.02)
    g.letters("MALIKUSSALEH", face, mid_v, 1.5, 0.5, out, ink, 0.02)
    g.windows((13, -W), (L - 9.5, -W), (0, -1), [(1.1, 3.0), (5.2, 7.4)], "teknik", 2.4, 3.4)


def kerawang(g, a, b, out, h, step=4.0, fin="#8fb832"):
    """Dinding kerawang putih di lantai atas dengan sirip hijau dan lengkung di lantai dasar."""
    n = math.hypot(b[0] - a[0], b[1] - a[1])
    k = max(1, round(n / step))
    d = ((b[0] - a[0]) / n, (b[1] - a[1]) / n)
    g.wall(a, b, 4.2, h - 0.6, "t-kisi", "#ffffff", out, 0.7)
    for h0, up in ((4.2, -1), (h - 0.6, 1)):
        q = [(p[0] + out[0] * o, p[1] + out[1] * o, h0) for p, o in ((a, 0), (b, 0), (b, 0.7), (a, 0.7))]
        g.quad(q, "t-plester", WHITE, (0, 0, up))
    for i in range(k + 1):
        c = (a[0] + d[0] * n * i / k, a[1] + d[1] * n * i / k)
        e = (c[0] + out[0] * 0.95, c[1] + out[1] * 0.95)
        w = 0.14
        u0, u1 = min(c[0], e[0]) - w * abs(d[0]), max(c[0], e[0]) + w * abs(d[0])
        v0, v1 = min(c[1], e[1]) - w * abs(d[1]), max(c[1], e[1]) + w * abs(d[1])
        g.box(u0, u1, v0, v1, -SINK, h - 0.4, color=fin)
        if i < k:
            s = n * i / k
            g.arch(a, b, out, s + 0.35, n / k - 0.7, 0.14, 4.1, "#dfe3df", gap=0.11)
            g.opening(a, b, out, s + n / k / 2 - 1.1, 2.2, 0.9, 2.8, "rumah", depth=0.16)


def pustaka_selatan(M, b):
    """Pusat kegiatan: dak beton luas dengan panel surya, tandon biru, teritis seng, dan sirip abu-cokelat di ujung timur."""
    g = Gedung(M, b)
    L, W, h = g.L / 2, g.W / 2, 9.6
    body = rect(-L + 1, L - 3, -W + 2, W - 2)
    g.floor(2.0)
    g.base(body, h)
    g.quad([(*p, h) for p in body], "t-beton", "#dcd8cd", (0, 0, 1))
    for v in (-1, 1):
        e = v * (W - 2)
        kerawang(g, (-L + 1, e), (-11, e), (0, v), h)
        kerawang(g, (11, e), (L - 3.6, e), (0, v), h)
        g.box(-11, 11, min(e - v * 0.3, v * W), max(e - v * 0.3, v * W), -SINK, h - 0.3)
        g.wall((-10.6, v * W), (10.6, v * W), 1.0, h - 0.8, "t-kisi", "#ffffff", (0, v), 0.1)
        g.opening((-11, v * W), (11, v * W), (0, v), 9.4, 3.2, 0.14, 3.0, "pintu", depth=0.2)
        for u0, u1, o in ((-L + 1, -11, e), (-11, 11, v * W), (11, L - 3, e)):  # teritis seng miring dan lis jingga
            g.slab([(u0, o - v * 1.4, h + 0.7), (u1, o - v * 1.4, h + 0.7), (u1, o + v * 1.5, h - 0.2), (u0, o + v * 1.5, h - 0.2)], "t-seng", "#b9c0c6", "#dfe2e3", "#eca23a", 0.22)
    kerawang(g, (-L + 1, -W + 2), (-L + 1, W - 2), (-1, 0), h)
    for u in (-L + 5, L - 9):  # rumah tangga di atap
        g.box(u - 3.5, u + 3.5, -W + 4, W - 6, h, h + 2.8, top="t-beton", top_color="#d2cec3")
    for r in range(6):  # panel surya
        v = -W + 5 + r * 2.1
        g.slab([(-26, v + 1.5, h + 0.55), (-10, v + 1.5, h + 0.55), (-10, v, h + 1.05), (-26, v, h + 1.05)], "t-kaca", "#22304a", "#777d80", "#8a9094", 0.06)
    ridge = [(-1.5, -0.5), (2.5, -0.5)]  # limas kaca di atas aula
    q = [(-4.5, -4.5), (5.5, -4.5), (5.5, 3.5), (-4.5, 3.5)]
    for i, (p0, p1) in enumerate(zip(q, q[1:] + q[:1])):
        t = {0: [ridge[1], ridge[0]], 1: [ridge[1]], 2: [ridge[0], ridge[1]], 3: [ridge[0]]}[i]
        g.quad([(*p0, h), (*p1, h), *[(*k, h + 2.1) for k in t]], "t-kaca", "#ffffff", (0, 0, 1))
    for i in range(5):
        g.tank(-5 + i * 2.5, W - 3.2, h, "#2f62a8")
    for i in range(5):  # sirip tinggi di ujung timur
        v = -W + 1.5 + i * (2 * W - 3) / 4
        g.box(L - 3.2, L - 0.2 - abs(i - 2) * 0.35, v - 0.5, v + 0.5, -SINK, h + 3.2, color="#6f6569")
    g.box(L - 3.4, L - 2.6, -W + 1.5, W - 1.5, -SINK, h + 2.6, color="#7a7073")


def fisip(M, b):
    """FISIP: bingkai putih, sirip kayu dan bata di muka timur (+v), atap seng marun di balik parapet."""
    g = Gedung(M, b)
    g.floor(2.0)
    wood, brick, maroon = "#ffffff", "#ffffff", "#85404f"
    big, low, back = rect(0.95, 26.1, -15.9, 15.9), rect(-26.2, 0.95, -8.6, 4.95), rect(-5.35, 0.95, -15.9, -8.6)
    for pts, h in ((big, 11.4), (low, 9.6), (back, 9.6)):
        g.base(pts, h)
        inner = g.grown(pts, -0.6)
        cu, cv, l, w = g._size(inner)
        g.slab([(cu - l / 2, cv - w / 2, h - 0.6), (cu + l / 2, cv - w / 2, h - 0.6), (cu + l / 2, cv + w / 2, h - 0.15), (cu - l / 2, cv + w / 2, h - 0.15)], "t-seng", maroon)
        g.ring(pts, 0.6, h - 1.2, h + 0.35)
    # Muka timur gedung besar: serambi berkolom, lalu bingkai putih berisi sirip kayu.
    a, c = (0.95, 15.9), (26.1, 15.9)
    g.wall(a, c, 0.5, 3.6, "t-plester", "#a9aaa6", (0, 1), 0.05)
    g.windows(a, c, (0, 1), [(0.14, 2.9)], "pintu", 2.6, 4.2, 1.2)
    for i in range(7):
        g.column(1.6 + i * 3.98, 17.2, 0.28, -SINK, 3.8, seg=8)
    g.box(0.95, 26.1, 15.9, 17.8, 3.6, 4.2)
    g.box(0.95, 26.1, 15.9, 17.8, 10.2, 11.75)
    for u0, u1 in ((0.95, 2.4), (20.4, 21.4), (25.4, 26.1)):
        g.box(u0, u1, 15.9, 17.8, 4.2, 10.2)
    g.wall((2.4, 15.9), (20.4, 15.9), 4.2, 10.2, "t-kaca", "#8aa0a6", (0, 1), 0.05)
    for i in range(13):
        u = 3.1 + i * 1.38
        g.box(u, u + 0.28, 16.0, 17.7, 4.2, 9.0, "t-kayu", wood)
    g.wall((21.4, 15.9), (25.4, 15.9), 4.2, 10.2, "t-bata", brick, (0, 1), 0.05)
    g.opening(a, c, (0, 1), 21.4, 2.2, 5.4, 8.6, "teknik", depth=0.2)
    # Sisi utara (+u): kotak bata dan jendela berselang.
    a, c = (26.1, -15.9), (26.1, 15.9)
    for i in range(7):
        t = 1.0 + i * 4.35
        for r in range(3):
            h0 = 0.9 + r * 3.4
            if (i + r) % 2:
                g.quad([(26.1 + 0.08, -15.9 + t, h0 - 0.3), (26.1 + 0.08, -15.9 + t + 3.6, h0 - 0.3), (26.1 + 0.08, -15.9 + t + 3.6, h0 + 2.5), (26.1 + 0.08, -15.9 + t, h0 + 2.5)], "t-bata", brick, (1, 0, 0))
            g.opening(a, c, (1, 0), t + 0.6, 2.4, h0, h0 + 1.9, "teknik", depth=0.16)
    # Sisi barat dan massa selatan.
    g.windows((0.95, -15.9), (26.1, -15.9), (0, -1), [(1.1, 2.9), (4.6, 6.4), (8.0, 9.6)], "teknik", 2.4, 3.6)
    g.windows((-26.2, -8.6), (-5.35, -8.6), (0, -1), [(1.1, 2.9), (5.0, 7.0)], "teknik", 2.4, 3.6)
    g.windows((-5.35, -15.9), (0.95, -15.9), (0, -1), [(1.1, 2.9), (5.0, 7.0)], "teknik", 2.0, 2.6)
    a, c = (-26.2, 4.95), (0.95, 4.95)
    for i in range(1, 5):
        g.opening(a, c, (0, 1), 1.6 + i * 5.2, 2.8, 1.0, 2.9, "teknik")
    for u in (-14.4, -5.2):  # hiasan kerawang ungu
        g.quad([(u - 2.4, 5.03, 4.1), (u + 2.4, 5.03, 4.1), (u + 2.4, 5.03, 8.0), (u - 2.4, 5.03, 8.0)], "t-kisi", "#7a5590", (0, 1, 0))
    g.emblem(-22.6, 4.95, 6.7, 2.3, (0, 1))
    g.letters("UNIVERSITAS", -22.6, 4.95, 4.85, 0.42, (0, 1), "#33312e")
    g.letters("MALIKUSSALEH", -22.6, 4.95, 4.3, 0.55, (0, 1), "#33312e", 0.02)
    g.windows((-26.2, -8.6), (-26.2, 4.95), (-1, 0), [(1.1, 2.9), (5.0, 7.0)], "teknik", 2.4, 4.2)
    g.tank(22, -12, 11.2)
    g.box(20.4, 26.1, 15.9, 17.8, 4.2, 5.3)
    g.letters("FISIP", 23.2, 17.8, 4.15, 1.35, (0, 1), "#5b3a8c", 0.02)


PATCH = ["#8fa83a", "#a9b94a", "#6f8f2e", "#c3b45a", "#b6c463", "#7d9c34", "#cdbd74"]  # kotak hijau FEB


def patch(g, a, b, out, h0, h1, s=1.9, gap=0.1, colors=PATCH):
    """Pelapis kotak-kotak hijau dan kuning zaitun khas FEB."""
    n = math.hypot(b[0] - a[0], b[1] - a[1])
    c, r = max(1, round(n / s)), max(1, round((h1 - h0) / s))
    for i in range(c):
        for j in range(r):
            p = lambda t: (a[0] + (b[0] - a[0]) * t / c, a[1] + (b[1] - a[1]) * t / c)
            color = colors[(i * 5 + j * 3 + (i * j) % 4) % len(colors)]
            g.wall(p(i), p(i + 1), h0 + (h1 - h0) * j / r, h0 + (h1 - h0) * (j + 1) / r, "t-plester", color, out, gap)


def feb(M, b, turn=0, nama="EKONOMI", colors=PATCH, cream="#e6d59a", gold="#e58a1e", sayap=None, tandon="#c8402f"):
    """FEB dan Fakultas Pertanian: kotak-kotak berwarna, dinding kaca, dan atap lengkung di ujung timur (+u); muka utara (-v).
    `sayap`: warna sayap barat bila berbeda dari `cream`."""
    g = Gedung(M, b, turn)
    L, W = g.L / 2, g.W / 2
    g.floor(2.4)
    east, west = rect(5, L, -W, W), rect(-L, 5, -W + 0.8, W)
    g.base(east, 8.4, cream)  # sampai kaki atap lengkung; sisanya dinding ujung dari barrel()
    g.base(west, 7.6, cream)
    g.flat_roof(west, 7.6, 0.7, edge=sayap or cream)
    g.box(-6, 4.9, -W + 6, W - 3, 7.6, 10.6, top="t-beton", top_color="#dad6cb")
    g.ring(rect(-6, 4.9, -W + 6, W - 3), 0.3, 10.5, 11.2)
    # Muka utara.
    roof = lambda u: min(10.2, 8.1 + 3.4 * math.sin(math.pi * (0.42 + 0.56 * (u - 4.3) / (L - 3.6))))  # kaca berhenti di bawah atap lengkung
    g.quad([(14.5, -W - 0.5, 0.6), (24.2, -W - 0.5, 0.6), *[(u, -W - 0.5, roof(u)) for u in (24.2, 23, 21.5, 20, 14.5)]], "t-kaca", "#ffffff", (0, -1, 0))
    for u in (14.5, 24.2):
        g.quad([(u, -W, 0.6), (u, -W - 0.5, 0.6), (u, -W - 0.5, roof(u)), (u, -W, roof(u))], "t-plester", WHITE, (1 if u > 20 else -1, 0, 0))
    patch(g, (5, -W), (14.4, -W), (0, -1), 0.5, 10.4, colors=colors)
    patch(g, (24.3, -W), (L, -W), (0, -1), 0.5, 8.4, colors=colors)
    g.emblem(9.7, -W - 0.1, 8.3, 2.5, (0, -1), gold=gold)
    g.letters("FAKULTAS", 9.7, -W - 0.1, 6.15, 0.75, (0, -1), "#3a2f1e", 0.02)
    g.letters(nama, 9.7, -W - 0.1, 5.2, 1.0 if len(nama) < 8 else 0.86, (0, -1), "#3a2f1e", 0.03)
    patch(g, (-8, -W + 0.8), (0.5, -W + 0.8), (0, -1), 3.8, 7.6, colors=colors)
    g.wall((-24.5, -W + 0.8), (-10, -W + 0.8), 1.2, 6.0, "t-kaca", "#f2f6f2", (0, -1), 0.12)
    g.slab([(-7.5, -W + 0.8, 3.9), (0.5, -W + 0.8, 3.9), (0.5, -W - 3.4, 3.6), (-7.5, -W - 3.4, 3.6)], "t-seng", "#e8e4cf", edge=WHITE)
    for u in (-7, 0):
        g.column(u, -W - 3, 0.2, -SINK, 3.6, "#e9e7da", seg=8)
    g.windows((-7.5, -W + 0.8), (0.5, -W + 0.8), (0, -1), [(0.14, 3.0)], "pintu", 2.4, 2.6, 0.2)
    for k in range(4):
        g.box(-7.5, 0.5, -W - 0.4 - k * 0.45, -W + 0.8, -SINK, 0.6 - k * 0.14, color="#dedbd0")
    # Sisi timur, barat, selatan.
    patch(g, (L, -W), (L, -W + 5.7), (1, 0), 0.5, 8.4, colors=colors)
    g.windows((L, -W + 6), (L, W), (1, 0), [(1.1, 2.9), (4.8, 6.6)], "teknik", 2.4, 3.2)
    if sayap:
        g.wall((-L, -W + 0.8), (-9, -W + 0.8), 0.5, 7.3, "t-plester", sayap, (0, -1), 0.07)
        g.wall((-L, -W + 0.8), (-L, W), 0.5, 7.3, "t-plester", sayap, (-1, 0), 0.07)
    else:
        patch(g, (-L, W - 5), (-L, W), (-1, 0), 0.5, 7.6, colors=colors)
    g.windows((-L, -W + 0.8), (-L, W - 5), (-1, 0), [(1.1, 2.9), (4.6, 6.4)], "teknik", 2.4, 3.2)
    g.windows((-L, W), (5, W), (0, 1), [(1.1, 2.9), (4.6, 6.4)], "teknik", 2.4, 3.4)
    g.windows((5, W), (L, W), (0, 1), [(1.1, 2.9), (4.6, 6.4), (8.0, 9.6)], "teknik", 2.4, 3.4)
    g.barrel(5, L, -W, W, 8.6, 3.4, "v", (0.7, 1.6), "#f5f8fa", cream, a0=0.42, a1=0.98)
    for u, v in ((-3, 2), (-0.8, 2), (-22, 8)):
        g.tank(u, v, 10.6 if u > -10 else 7.6, tandon)


def teknik_baru(M, blocks):
    """Dekanat Fakultas Teknik: lantai dasar berkolom, kerawang putih di atas, atap seng lengkung, menara bilah kayu."""
    centre = [sum(frame(b["pts"])[k] for b in blocks if b["style"] == "baru") / 4 for k in (0, 1)]
    for i, b in enumerate(blocks):
        g = Gedung(M, b)
        L, W = g.L / 2, g.W / 2
        side = 1 if g.local(centre)[1] > 0 else -1  # sisi yang menghadap taman tengah
        g.floor(1.8, step=i)
        if b["style"] == "merah":  # gedung lama beratap merah di timur
            g.base(g.poly, 3.8, "#f1ead8")
            for a, c, out, n in g.edges(g.poly):
                g.windows(a, c, out, [(1.0, 2.5)], "rumah", 1.9, 3.2)
            g.gable(-L, L, -W, W, 3.8, 1.9, 0.9, "t-seng", "#94403e", "#f1ead8")
            continue
        if b["style"] == "modern":  # penghubung beratap dak
            g.base(g.poly, 3.9)
            g.flat_roof(g.grown(g.poly, 1.0), 4.4, 0.35)
            continue
        core = rect(-L + 1.6, L - 1.6, -W + 2.2, W - 2.2)
        g.base(core, 4.4, "#b9bcbd")
        top = rect(-L + 0.6, L - 0.6, -W + 0.6, W - 0.6)
        g.solid(top, 4.2, 8.6, color="#f0f2f2", under=True)
        for a, c, out, n in g.edges(top):
            g.wall(a, c, 4.9, 8.0, "t-seng", "#ffffff", out, 0.1)  # bilah putih tegak
            k = max(1, round(n / 5.2))
            for j in range(k + 1):
                p = (a[0] + (c[0] - a[0]) * j / k, a[1] + (c[1] - a[1]) * j / k)
                g.column(p[0] - out[0] * 0.3, p[1] - out[1] * 0.3, 0.26, -SINK, 4.3, "#e4e6e6", seg=8)
                # Batang miring penopang teritis.
                q = (p[0] + out[0] * 0.1, p[1] + out[1] * 0.1)
                d = ((c[0] - a[0]) / n * 0.12, (c[1] - a[1]) / n * 0.12)
                r = (q[0] + out[0] * 1.9, q[1] + out[1] * 1.9)
                if abs(out[1]) > 0.5:
                    g.slab([(q[0], q[1], 7.4), (q[0] + d[0], q[1] + d[1], 7.4), (r[0] + d[0], r[1] + d[1], 9.0), (r[0], r[1], 9.0)], "t-plester", "#8d9498", "#8d9498", "#8d9498", 0.1)
        for a, c, out, n in g.edges(core):
            g.windows(a, c, out, [(0.14, 3.0)], "pintu", 2.6, 4.4)
        arc = (0.06, 0.66) if side > 0 else (0.34, 0.94)  # puncak di sisi taman, melandai ke luar
        g.barrel(-L + 0.6, L - 0.6, -W + 0.6, W - 0.6, 8.7, 2.4, "u", (1.0, 2.2), "#f4f7f9", "#f0f2f2", a0=arc[0], a1=arc[1])
        if i < 2:  # tulisan di bilah putih yang menghadap taman, di kiri serambi
            r = g.facing((0, side))[0][0]
            for text, h, size in ((("Gedung", 6.75, 1.0), ("Dekanat", 5.5, 1.25)), (("Auditorium", 6.75, 1.0), ("Teknik", 5.5, 1.25)))[i]:
                g.letters(text, -r * (13.0, 5.2)[i], side * (W - 0.5), h, size, (0, side), "#4b5157", 0.02)
        if i == 0:  # serambi masuk beratap lengkung
            v0, v1 = sorted((side * (W - 0.6), side * (W + 6)))
            g.barrel(-6, 6, v0, v1, 5.6, 1.1, "u", (0.6, 0.6), "#f4f7f9", a0=arc[0], a1=arc[1], seg=6, thick=0.25)
            for u in (-5.6, 0, 5.6):
                g.column(u, side * (W + 5.6), 0.2, -SINK, 5.6, "#e4e6e6", seg=8)
        if i == 2:  # menara bilah kayu di ujung barat, menghadap taman
            g.box(-L - 0.2, -L + 2.4, -W - 0.4, -W + 2.0, -SINK, 13.2, "t-kayu", "#ffffff")


def energi(M, blocks):
    """Laboratorium Energi Terbarukan: dinding putih berkisi, atap gelap satu arah, muka utara (-z) bersudut naik."""
    for i, b in enumerate(blocks):
        g = Gedung(M, b)
        L, W, h = g.L / 2, g.W / 2, 7.2 + (i == 0) * 0.8
        g.floor(2.0, step=i)
        g.base(g.poly, h)
        for a, c, out, n in g.edges(g.poly):
            k = max(1, round(n / 4.2))
            for j in range(k):
                s = n * j / k
                if j % 2:
                    g.opening(a, c, out, s + 0.5, n / k - 1.0, 0.8, h - 1.0, "bilah", "#eef3f5")
                else:
                    g.opening(a, c, out, s + 0.6, n / k - 1.2, 1.0, 3.0, "teknik")
                    g.opening(a, c, out, s + 0.6, n / k - 1.2, 4.4, 6.2, "teknik")
                p = (a[0] + (c[0] - a[0]) * s / n, a[1] + (c[1] - a[1]) * s / n)
                w = (0.2 + abs(out[0]) * 0.3, 0.2 + abs(out[1]) * 0.3)
                g.box(p[0] - w[0], p[0] + w[0], p[1] - w[1], p[1] + w[1], -SINK, h, color="#f8f9f9")
        lift = (0.4, 3.2)
        u0, u1 = -L - 0.9, L + 0.9
        g.slab([(u0, -W - 0.9, h + lift[0]), (u1, -W - 0.9, h + lift[1]), (u1, W + 0.9, h + lift[1]), (u0, W + 0.9, h + lift[0])], "t-seng", "#46484e", "#dfe2e3", "#ffffff", 0.35)
        k = lambda u: h + lift[0] + (lift[1] - lift[0]) * (u - u0) / (u1 - u0) - 0.34
        for v, s in ((-W, -1), (W, 1)):
            g.quad([(-L, v, h - 0.1), (L, v, h - 0.1), (L, v, k(L)), (-L, v, k(-L))], "t-plester", WHITE, (0, s, 0))
        for u, s in ((-L, -1), (L, 1)):
            g.quad([(u, -W, h - 0.1), (u, W, h - 0.1), (u, W, k(u)), (u, -W, k(u))], "t-plester", WHITE, (s, 0, 0))
        if i == 0:  # menara nama di sisi atap yang tinggi
            t0, t1, face = L - 5.6, L + 1.1, -W - 1.2
            g.box(t0, t1, face, -W + 0.6, -SINK, h + 4.0, color="#f6f7f7")
            c, ink = (t0 + t1) / 2, "#26282b"
            g.emblem(c, face, 9.5, 2.7, (0, -1))
            for text, at, size in (("UNIVERSITAS", 7.5, 0.4), ("MALIKUSSALEH", 6.95, 0.55), ("LABORATORIUM TEKNIK", 5.6, 0.46), ("ENERGI", 4.6, 0.95), ("TERBARUKAN", 3.65, 0.85)):
                g.letters(text, c, face, at, size, (0, -1), ink, 0.02)
        if i == 0:  # kanopi masuk
            g.slab([(-9, -W, 4.0), (3, -W, 4.0), (3, -W - 5.5, 4.0), (-9, -W - 5.5, 4.0)], "t-beton", "#e8e8e4", thick=0.6)
            for u in (-8.2, -3, 2.2):
                g.column(u, -W - 4.7, 0.28, -SINK, 3.5, seg=8)


def hukum(M, b):
    """Fakultas Hukum: gaya klasik krem-putih. Dua sayap berpilaster beratap seng putih, serambi empat kolom di tengah (+v)."""
    g = Gedung(M, b)
    L, W, cream, gold = g.L / 2, g.W / 2, "#f0e5c4", "#e2cd98"
    g.floor(2.4)
    mid, wings = rect(-9, 9, -W + 11, W - 2.6), [rect(-L, -9, -W, W - 3.4), rect(9, L, -W, W - 3.4)]
    g.base(mid, 11.0, cream)
    for pts in wings:
        g.base(pts, 9.6, cream)
        for a, c, out, n in g.edges(pts):
            k = max(1, round(n / 4.5))
            for j in range(k + 1):
                p = (a[0] + (c[0] - a[0]) * j / k, a[1] + (c[1] - a[1]) * j / k)
                w = (0.55 + 0.1 * abs(out[0]), 0.55 + 0.1 * abs(out[1]))
                q = (p[0] + out[0] * 0.35, p[1] + out[1] * 0.35)
                g.box(q[0] - w[0], q[0] + w[0], q[1] - w[1], q[1] + w[1], -SINK, 9.6, color="#fafaf6")
                if j < k:
                    s = n * j / k + 0.75
                    g.opening(a, c, out, s + 0.25, n / k - 2.0, 1.2, 4.2, "bilah", depth=0.12, rim=gold)
                    g.opening(a, c, out, s + 0.25, n / k - 2.0, 5.4, 8.4, "bilah", depth=0.12, rim=gold)
                    e0 = tuple(a[m] + (c[m] - a[m]) * (s - 0.05) / n for m in (0, 1))
                    e1 = tuple(a[m] + (c[m] - a[m]) * (s + n / k - 1.45) / n for m in (0, 1))
                    g.wall(e0, e1, 4.4, 5.2, "t-plester", gold, out, 0.1)
        g.ring(g.grown(pts, 0.9), 1.3, 9.2, 10.0, color="#fbfbf8")
        g.hip(g.grown(pts, -0.6), 9.95, 2.0, 0.2, "t-seng", "#f3f6f9")
    # Badan tengah dan serambi.
    front = W - 2.6
    a, c = (-9, front), (9, front)
    g.opening(a, c, (0, 1), 7.2, 3.6, 0.6, 4.2, "pintu")
    g.wall((-1.8, front), (1.8, front), 5.2, 9.0, "t-kaca", "#dfe9ec", (0, 1), 0.08)
    g.letters("FAKULTAS HUKUM", 0, front, 4.5, 0.52, (0, 1), "#6d5a33", 0.02)
    g.emblem(0, front + 0.08, 7.9, 1.9, (0, 1), "#f2efe4", "#f2efe4", "#8d8a7c")
    for t in (1.2, 3.9, 11.8, 14.5):
        g.opening(a, c, (0, 1), t, 1.1, 1.0, 4.4, "teknik", rim=gold)
        g.opening(a, c, (0, 1), t, 1.1, 5.4, 8.8, "teknik", rim=gold)
    for u in (-9.6, -4.2, 4.2, 9.6):
        g.box(u - 0.95, u + 0.95, W + 0.4, W + 2.3, -SINK, 1.1, color=gold)
        g.column(u, W + 1.35, 0.68, 1.1, 9.9, cream, seg=16)
        g.box(u - 0.9, u + 0.9, W + 0.45, W + 2.25, 9.4, 9.95, color=gold)
    roof = rect(-10.6, 10.6, -W + 11, W + 2.4)
    g.solid(roof, 9.95, 11.1, color=cream, under=True)
    g.solid(g.grown(roof, 0.35), 11.1, 11.5, color=gold, under=True)
    g.solid(g.grown(roof, 0.1), 11.5, 12.3, color=cream)
    g.solid(g.grown(roof, 0.9), 12.3, 12.8, color=gold, under=True)
    g.quad([(*p, 12.85) for p in g.grown(roof, 0.4)], "t-beton", "#cfcabe", (0, 0, 1))
    g.ring(g.grown(roof, 1.0), 0.6, 12.6, 13.3, color=cream)
    for u in (-1.2, 1.2):
        g.tank(u, 0, 12.85)
    for k in range(4):
        g.box(-10.6 - k * 0.1, 10.6 + k * 0.1, front, W + 2.6 + k * 0.45, -SINK, 0.6 - k * 0.14, color="#e6e2d6")


def aula(M, b):
    """Gedung Aula Cut Meutia: dinding krem, serambi berkolom di muka (+u), genteng marun."""
    g = Gedung(M, b)
    g.floor(1.6)
    g.base(g.poly, 5.6, "#efe7cf")
    g.skirt(g.poly, 0.08, 4.6, 5.5, "#f6f1e0")
    for a, c, out, n in g.edges(g.poly):
        g.windows(a, c, out, [(1.0, 3.6)], "rumah", 2.0, 3.6)
    e = max(u for u, _ in g.poly)
    g.slab([(e, -4.4, 4.6), (e, 4.8, 4.6), (e + 4, 4.8, 4.6), (e + 4, -4.4, 4.6)], "t-beton", "#d9d4c6", thick=0.7)
    for v in (-3.9, -1.2, 1.6, 4.3):
        g.box(e + 3.2, e + 3.8, v - 0.3, v + 0.3, -SINK, 4.0)
    g.opening((e, -4.0), (e, 4.4), (1, 0), 2.9, 2.6, 0.14, 2.9, "pintu", depth=0.2)
    g.hip(g.poly, 5.6, 3.6, 1.2, "t-genteng", "#87423f")


def kuliah(M, b):
    """Ruang Kuliah Umum A. Belum ada foto gedung jadi (di citra satelit masih dibangun): bentuk umum gedung baru."""
    g = Gedung(M, b)
    g.floor(1.8)
    g.base(g.poly, 7.4)
    g.skirt(g.poly, 0.12, 3.45, 3.95, "#dfe2e2")
    for a, c, out, n in g.edges(g.poly):
        g.windows(a, c, out, [(1.1, 2.9), (4.6, 6.4)], "teknik", 2.8, 3.8)
    g.flat_roof(g.poly, 7.5, 0.8)


def monumen(M, b):
    """Monumen Unimal Hebat: tembok rendah tiga petak, lengkung merah berlekuk, huruf kuning, lambang di tengah."""
    g = Gedung(M, b)
    L, W, top = g.L / 2, g.W / 2, 1.35
    out = (0, 1 if g.dir(0, 1)[0] > 0 else -1)  # menghadap timur laut, ke arah kendaraan dari gerbang
    white, lime = "#f7f7f3", "#6da544"
    side = lambda u0, u1, h0, h1, d0, d1, c: g.box(u0, u1, *sorted((out[1] * d0, out[1] * d1)), h0, h1, color=c)
    side(-L + 0.1, L - 0.1, -SINK, top, -0.18, 0.18, lime)
    side(-L + 0.1, L - 0.1, top, top + 0.2, -0.3, 0.32, white)
    n = (2 * L - 0.4) / 3
    for i in range(4):
        u = -L + 0.2 + i * n
        side(u - 0.2, u + 0.2, -SINK, top + 0.3, -0.36, 0.38, "#23402f")
        if i == 3:
            continue
        for k in (0.2, n - 0.42):
            side(u + k, u + k + 0.22, -SINK, top, -0.24, 0.26, white)
        c = u + n / 2
        side(c - 1.2, c + 1.2, 0.45, top, -0.23, 0.25, "#1b1d1f")
        for j in range(5):  # pelat tulisan kecil
            x = c - 0.86 + j * 0.43
            side(x - 0.16, x + 0.16, 0.85, 1.2, 0.25, 0.29, "#98a08e")
        side(u + 0.42, u + n - 0.42, -SINK, 0.32, 0.26, 0.85, "#4a3328")
        for j in range(8):
            x, y = u + 0.68 + j * (n - 1.36) / 7, out[1] * (0.52 + 0.07 * (-1) ** j)
            g.column(x, y, 0.2, 0.32, 0.55 + 0.06 * (j % 3), "#3f7a35", seg=6)
            g.column(x, y, 0.13, 0.55 + 0.06 * (j % 3), 0.66 + 0.06 * (j % 3), ("#c4485f", "#e8a8b4", "#5d9440")[j % 3], seg=6)
    # Lengkung merah: separuh kanan tepi luar dan tepi dalam, diukur dari foto; titik berpasangan membentuk pita.
    outer = [(0, 2.6), (0.22, 2.36), (0.62, 2.2), (1.3, 2.16), (1.95, 2.08), (2.42, 1.88), (2.66, 1.6), (3.1, 1.7), (3.65, 1.66), (4.2, 1.44), (4.6, 1.04), (4.74, 0.6), (4.62, 0.2), (4.45, 0)]
    inner = [(0, 1.98), (0.2, 1.8), (0.6, 1.64), (1.25, 1.58), (1.75, 1.52), (2.15, 1.36), (2.45, 1.12), (3.0, 1.18), (3.45, 1.14), (3.8, 0.98), (4.02, 0.74), (4.1, 0.5), (4.02, 0.2), (3.85, 0)]
    H = top + 0.2

    def smooth(pts, seg=3):  # lengkung Catmull-Rom; titik ke-6 adalah lekuk tajam di antara dua busur
        out = []
        for part in (pts[:7], pts[6:]):
            q = [part[0], *part, part[-1]]
            out += [tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t**3) for k in (0, 1))
                    for a, b, c, d in zip(q, q[1:], q[2:], q[3:]) for t in (j / seg for j in range(seg))]
        return [*out, pts[-1]]

    outer, inner = smooth(outer), smooth(inner)
    for s in (-1, 1):
        for i in range(len(outer) - 1):
            g.panel([(s * x, y) for x, y in (outer[i], outer[i + 1], inner[i + 1], inner[i])], 0, -out[1] * 0.12, H, out, "#d3222a", 0.24, back=True)
    r = g.facing(out)[0][0]
    for h in (0.55, 0.98):  # rangka penyangga huruf
        side(-4.0, 4.0, H + h - 0.03, H + h + 0.03, -0.1, -0.04, "#7b7f80")
    for text, x in (("UNIMAL", -2.18), ("HEBAT", 2.1)):
        g.letters(text, r * x, 0, H + 0.45, 0.8, out, "#f5c518", 0.035, back=True)
    g.emblem(0, 0, H + 0.78, 1.2, out, petal="#f1f2ec", back=True)


# ---------- Lapangan ----------
# Kompleks voli, tenis, dan basket: ukuran dan letaknya dari citra satelit, bentuk tiang, pagar, dan warnanya dari foto 2019-2026.
MERAH, HIJAU = "#b9655a", "#5f8d6e"


def busur(u, v, r, a0=0.0, a1=360.0, n=32):
    """Titik busur berjari-jari r; sudut dalam derajat dari +u ke +v. Lingkaran penuh tanpa titik penutup."""
    k = n if a1 - a0 >= 360 else n - 1
    return [(u + r * math.cos(math.radians(a0 + (a1 - a0) * i / k)), v + r * math.sin(math.radians(a0 + (a1 - a0) * i / k))) for i in range(n)]


def jaring(g, a, b, h0, h1, color, out=None):
    """Bidang jaring tembus pandang, tergambar dari dua sisi."""
    g.quad([(*a, h0), (*b, h0), (*b, h1), (*a, h1)], "t-jaring", color, out)


def pagar(M, b):
    """Pagar kawat berjaring hijau: tiang tiap ±3 m, pipa mendatar di atas, tengah, dan bawah."""
    g = Gedung(M, b)
    n, e = max(1, round(g.L / 3)), g.L / 2
    for i in range(n + 1):
        g.column(-e + g.L * i / n, 0, 0.045, -SINK, g.h, "#7f958a", seg=6)
    for h in (0.12, g.h / 2, g.h - 0.05):
        g.box(-e, e, -0.025, 0.025, h, h + 0.05, color="#7f958a")
    jaring(g, (-e, 0), (e, 0), 0.12, g.h, "#3f8f6c")


def net(g, u, v, w, h0, h1, color, axis):
    """Net selebar w m dengan dua tiang dan pita putih di tepi atasnya."""
    P = (lambda t, k=0: (u + t, v + k)) if axis == "u" else (lambda t, k=0: (u + k, v + t))
    for t in (-w / 2, w / 2):
        g.column(*P(t), 0.05, 0, h1 + 0.05, "#e8eae6", seg=8)
    jaring(g, P(-w / 2), P(w / 2), h0, h1, color)
    g.bar((*P(-w / 2), h1), (*P(w / 2), h1), 0.03, "#f7f7f4")


def ring_basket(g, u, v, s):
    """Tiang hitam di belakang garis akhir v; papan kaca berbingkai putih menghadap ke -s."""
    hitam, papan = "#25282b", v - s * 1.2
    g.column(u, v + s * 0.6, 0.11, 0, 3.5, hitam, seg=8)
    for h0, h1 in ((3.4, 3.62), (2.9, 3.15)):
        g.bar((u, v + s * 0.6, h0), (u, papan + s * 0.03, h1), 0.05, hitam)
    g.box(u - 0.9, u + 0.9, papan - 0.02, papan + 0.02, 2.9, 3.95, color=hitam)
    muka = papan - s * 0.06
    for u0, u1, h0, h1, k, c in ((-0.9, 0.9, 2.9, 3.95, 0, "#f7f7f4"), (-0.83, 0.83, 2.97, 3.88, 0.04, "#c3cfd1"), (-0.3, 0.3, 3.05, 3.5, 0.08, hitam), (-0.24, 0.24, 3.11, 3.44, 0.12, "#c3cfd1")):
        g.wall((u + u0, muka - s * k), (u + u1, muka - s * k), h0, h1, color=c, out=(0, -s))
    pusat = muka - s * 0.42
    bibir = busur(u, pusat, 0.2, n=8)
    g.ring(bibir, 0.02, 3.03, 3.07, color="#d8582a")
    g.bar((u, muka - s * 0.12, 3.05), (u, pusat + s * 0.24, 3.05), 0.04, "#d8582a")
    for (a, b), (c, d) in zip(zip(bibir, bibir[1:] + bibir[:1]), zip(*(lambda q: (q, q[1:] + q[:1]))(busur(u, pusat, 0.13, n=8)))):
        g.quad([(*c, 2.6), (*d, 2.6), (*b, 3.03), (*a, 3.03)], "t-jaring", "#f7f7f4")


def lampu(g, u, v, arah):
    """Tiang lampu 9 m dengan dua lampu sorot; `arah` ke lapangan yang diterangi, sepanjang v."""
    g.column(u, v, 0.08, 0, 9, "#dfe3e0", seg=8)
    g.box(u - 0.8, u + 0.8, v - 0.05, v + 0.05, 9, 9.1, color="#dfe3e0")
    for k in (-0.6, 0.6):
        g.box(u + k - 0.22, u + k + 0.22, v + arah * 0.2 - 0.12, v + arah * 0.2 + 0.12, 9.1, 9.42, color="#c9cfcc")


def kursi_wasit(g, u, v):
    """Kursi wasit tenis bercat putih di samping net."""
    for a in (-0.3, 0.3):
        for b in (-0.35, 0.35):
            g.bar((u + a, v + b, 0.07), (u + a * 0.75, v + b * 0.75, 1.75), 0.025, "#f3f4f1")
    g.box(u - 0.28, u + 0.28, v - 0.3, v + 0.3, 1.75, 1.8, color="#f3f4f1")
    for b in (-0.26, 0.26):
        g.bar((u, v + b, 1.8), (u, v + b, 2.4), 0.025, "#f3f4f1")
    g.box(u - 0.025, u + 0.025, v - 0.3, v + 0.3, 2.1, 2.4, color="#f3f4f1")


def lapangan_keras(M, l):
    datar = [b for b in l["blocks"] if b["h"] == 0]
    *pagar_, bangku = [b for b in l["blocks"] if b["h"] > 0]
    for b in datar:
        k = Gedung(M, b)
        k.solid(k.poly, -SINK, 0.07, "t-beton", MERAH)
    for b in pagar_:
        pagar(M, b)
    g = Gedung(M, datar[0], turn=1)  # sumbu dari petak tenis: u ke timur, v ke selatan, titik nol di tengahnya
    assert g.ux > 0.9 and g.uz < 0, (g.ux, g.uz)
    datarkan = lambda pts, h, c: g.quad([(*p, h) for p in pts], "t-beton", c, (0, 0, 1))  # tanpa sisi: tebalnya cuma jarak antibertumpuk
    cat = lambda u, v, w, p, h=0.11, c=HIJAU: datarkan(rect(u - w / 2, u + w / 2, v - p / 2, v + p / 2), h, c)
    kotak = lambda u0, u1, v0, v1, h=0.15: g.stripe(rect(u0, u1, v0, v1), h)
    garis = lambda a, b, h=0.15: g.stripe([a, b], h, closed=False)
    # Voli 18 x 9 m, net melintang di tengah.
    u, v = -0.2, -29.1
    cat(u, v, 18, 9)
    kotak(u - 8.96, u + 8.96, v - 4.46, v + 4.46)
    for k in (-3, 0, 3):
        garis((u + k, v - 4.42), (u + k, v + 4.42))
    net(g, u, v, 10, 1.43, 2.43, "#f1f1ec", "v")
    # Dua lapangan tenis, 23,77 x 10,97 m.
    for u in (-8.4, 8.0):
        v = -0.5
        cat(u, v, 10.97, 23.77)
        kotak(u - 5.44, u + 5.44, v - 11.84, v + 11.84)
        for k in (-4.115, 4.115):
            garis((u + k, v - 11.8), (u + k, v + 11.8))
        for k in (-6.4, 6.4):
            garis((u - 4.07, v + k), (u + 4.07, v + k))
        garis((u, v - 6.36), (u, v + 6.36))
        net(g, u, v, 12.4, 0.12, 1.0, "#39413d", "u")
        kursi_wasit(g, u + math.copysign(6.9, -u), v)
    # Dua lapangan basket: kotak penjaga dan lingkaran tengah merah, sisanya hijau.
    for u in (-8.7, 8.3):
        v = 38.1
        cat(u, v, 14.6, 28)
        datarkan(busur(u, v, 1.8), 0.15, MERAH)
        kotak(u - 7.26, u + 7.26, v - 13.96, v + 13.96, 0.19)
        g.stripe(busur(u, v, 1.8), 0.19)
        for a, b in ((-7.22, -1.84), (1.84, 7.22)):
            garis((u + a, v), (u + b, v), 0.19)
        for s in (-1, 1):
            tepi, dalam = v + s * 13.92, v + s * 8.2
            cat(u, (v + s * 13.95 + dalam) / 2, 4.9, 5.75, 0.15, MERAH)
            g.stripe([(u - 2.45, tepi), (u - 2.45, dalam), (u + 2.45, dalam), (u + 2.45, tepi)], 0.19, closed=False)
            g.stripe(busur(u, dalam, 1.8, 180, 360, 17) if s > 0 else busur(u, dalam, 1.8, 0, 180, 17), 0.19, closed=False)
            pusat, a = v + s * 12.425, math.degrees(math.acos(6.6 / 6.75))
            lengkung = busur(u, pusat, 6.75, 180 + a, 360 - a, 25) if s > 0 else busur(u, pusat, 6.75, a, 180 - a, 25)
            g.stripe([(lengkung[0][0], tepi), *lengkung, (lengkung[-1][0], tepi)], 0.19, closed=False)
            ring_basket(g, u, v + s * 14, s)
    for u, v, arah in ((0.5, -22.2, -1), (6.3, -18.2, 1), (-15.2, 1.6, 1), (0.15, 11, -1), (6.1, 18.2, -1), (3.4, 56, -1)):
        lampu(g, u, v, arah)
    # Bangku pemain beratap di antara kedua lapangan tenis.
    k = Gedung(M, bangku)
    for u in (-2.9, 2.9):
        for v in (-0.6, 0.6):
            k.column(u, v, 0.05, 0, 2.15, "#7f958a", seg=8)
    k.gable(-3, 3, -0.65, 0.65, 2.15, 0.35, 0.25, "t-seng", "#a4615c")
    for v in (-0.3, 0.3):
        k.box(-2.7, 2.7, v - 0.2, v + 0.2, 0.42, 0.48, "t-kayu", "#c8b7a8")
        for u in (-2.4, 0, 2.4):
            k.box(u - 0.05, u + 0.05, v - 0.15, v + 0.15, 0.07, 0.42, color="#8b8f8a")


def lapangan_bola(M, l):
    """Gawang besi putih bersisi segitiga, letaknya dari citra satelit. Rumputnya tanah biasa. Garisnya perkiraan, dan dilebarkan dari 12 ke 30 cm supaya terbaca di peta."""
    datar, *gawang = l["blocks"]
    tiang = [Gedung(M, b) for b in gawang]
    (ax, az), (bx, bz) = ((k.cx, k.cz) for k in tiang)
    p = math.dist((ax, az), (bx, bz))
    dx, dz = (bx - ax) / p, (bz - az) / p
    e, w = p / 2 - 0.8, 28  # garis gawang di mulut gawang
    mx, mz = (ax + bx) / 2, (az + bz) / 2
    g = Gedung(M, dict(y=datar["y"], h=0, pts=[(mx + dx * a - dz * b, mz + dz * a + dx * b) for a, b in rect(-e, e, -w, w)]))
    kapur = lambda pts, tutup=False: g.stripe(pts, 0.06, 0.3, "#e6e9dc", tutup)
    kapur(rect(-e, e, -w, w), True)
    kapur([(0, -w), (0, w)])
    kapur(busur(0, 0, 9.15, n=48), True)
    for s in (-1, 1):
        for panjang, lebar in ((16.5, 20.15), (5.5, 9.15)):
            kapur([(s * e, -lebar), (s * (e - panjang), -lebar), (s * (e - panjang), lebar), (s * e, lebar)])
        a = math.degrees(math.acos(5.5 / 9.15))
        kapur(busur(s * (e - 11), 0, 9.15, *((180 - a, 180 + a) if s > 0 else (-a, a)), 13))
    for k in tiang:
        s = math.copysign(1, k.local((mx, mz))[1])  # sisi mulut gawang
        depan, belakang, r, putih = s * 0.74, -s * 0.74, 0.06, "#f1f2ee"
        for u in (-3.66, 3.66):
            k.bar((u, depan, -0.4), (u, depan, 2.44), r, putih)
            k.bar((u, depan, 2.4), (u, belakang, 0.06), 0.035, putih)
            k.bar((u, depan, 0.06), (u, belakang, 0.06), 0.035, putih)
            k.quad([(u, depan, 0.06), (u, belakang, 0.06), (u, depan, 2.4)], "t-jaring", "#dfe7f2")
        k.bar((-3.72, depan, 2.44), (3.72, depan, 2.44), r, putih)
        k.bar((-3.66, belakang, 0.06), (3.66, belakang, 0.06), 0.035, putih)
        k.quad([(-3.66, belakang, 0.06), (3.66, belakang, 0.06), (3.66, depan, 2.4), (-3.66, depan, 2.4)], "t-jaring", "#dfe7f2")


JURUSAN = {  # gerbang, kolom, dinding, atap; Lab Teknik Sipil belum ada fotonya, jadi mengikuti tetangganya
    "teknik-mesin": dict(entry="#3aa352", column="#e8ac35", roof="#6f3a3c", name="MESIN"),
    "teknik-kimia": dict(entry="#41c98d", column="#eaae3c", roof="#86464a", board=("TEKNIK KIMIA", 1)),
    "teknik-industri": dict(entry="#e39160", column="#eab055", wall="#f3e6c4", roof="#8c454a"),
    "teknik-elektro": dict(entry="#8fb3d8", column="#e9dfb8", roof="#8a4449", board=("TEKNIK ELEKTRO", -1)),
    "lab-sipil": dict(entry="#e6d594", column="#efe5bd", roof="#b5605c"),
    "teknik-informatika": dict(entry="#e5d28c", column="#e5d28c", roof="#9c4c49"),
}


def lokasi(M, l):
    """Semua gedung satu lokasi dari assets/scene.json."""
    blocks = [b for b in l["blocks"] if b["h"] > 0]
    id = l["id"]
    if id in JURUSAN:
        jurusan(M, blocks[0], **JURUSAN[id])
    elif id in ("fakultas-teknik", "lab-energi"):
        {"fakultas-teknik": teknik_baru, "lab-energi": energi}[id](M, blocks)
    elif id in ("lapangan-voli", "sport-center"):
        {"lapangan-voli": lapangan_keras, "sport-center": lapangan_bola}[id](M, l)
    elif id in KHUSUS:
        KHUSUS[id](M, blocks[0])
    else:
        for b in blocks:
            rumah(M, b, **RUMAH.get(id, {}))


KHUSUS = {
    "gku-c": gku, "perpustakaan": pustaka_utara, "kewirausahaan": pustaka_selatan, "fisip": fisip, "feb": feb,
    "fakultas-hukum": hukum, "aula": aula, "rku-a": kuliah, "monumen": monumen,
}
RUMAH = {
    "rektorat": dict(wall="#f3ecd6", trim="#c9b48a", roof="#a85a49", h=3.8),
    "mushala": dict(wall="#f1ead2", trim="#4a9d6b", roof="#7c4a45", h=4.0),
    "pusat-bahasa": dict(wall="#eab13f", trim="#2f9d62", roof="#a14c44"),
}


def lain(M, b):
    """Bangunan OSM di luar daftar lokasi: rumah, atau balai jika benar-benar luas."""
    (balai if area([tuple(p) for p in b["pts"]]) > 700 else rumah)(M, b)
