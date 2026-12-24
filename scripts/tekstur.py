# Membuat tekstur gedung Kampus Bukit Indah di Blender 5.x. Tidak ada foto yang ditempel: tiap tekstur adalah relief
# yang dimodel mengikuti foto lapangan, lalu dirender tegak lurus dengan cahaya merata (bayangan celah ikut terekam).
#   blender -b --factory-startup -P scripts/tekstur.py [-- nama ...]
# Hasil: assets/tekstur/<nama>.png. Yang abu-abu diwarnai per gedung lewat warna titik (scripts/gedung.py).
import math, os, sys

import bpy
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = f"{ROOT}/assets/tekstur"
N = 512  # titik relief per sisi ubin


def noise(seed, cells, octaves=5, stretch=(1, 1)):
    """Derau halus 0..1 yang tepinya menyambung (kisi acak periodik, interpolasi kosinus)."""
    rng, out, amp, total = np.random.default_rng(seed), np.zeros((N, N)), 1.0, 0.0
    for o in range(octaves):
        nx, ny = max(1, cells * stretch[0] * 2**o), max(1, cells * stretch[1] * 2**o)
        if max(nx, ny) > N // 2:
            break
        g = rng.random((ny, nx))
        ax, ay = np.arange(N) * nx / N, np.arange(N) * ny / N
        i, j = ax.astype(int), ay.astype(int)
        s = lambda t: t * t * (3 - 2 * t)
        fx, fy = s(ax - i)[None, :], s(ay - j)[:, None]
        at = lambda r, c: g[np.ix_(r % ny, c % nx)]
        out += amp * ((at(j, i) * (1 - fx) + at(j, i + 1) * fx) * (1 - fy) + (at(j + 1, i) * (1 - fx) + at(j + 1, i + 1) * fx) * fy)
        total, amp = total + amp, amp / 2
    out /= total
    return (out - out.min()) / (out.max() - out.min())


def grid(w, h):
    """Koordinat meter tiap titik; baris 0 = tepi bawah ubin."""
    return np.meshgrid((np.arange(N) + 0.5) * w / N, (np.arange(N) + 0.5) * h / N)


def per_cell(seed, i, j, low, high):
    """Nilai acak tetap per petak (i, j)."""
    t = np.random.default_rng(seed).uniform(low, high, (64, 64))
    return t[j.astype(int) % 64, i.astype(int) % 64]


hexa = lambda s: np.array([int(s[k : k + 2], 16) / 255 for k in (1, 3, 5)])
grey = lambda v: np.repeat(np.clip(v, 0, 1)[..., None], 3, 2)
mix = lambda a, b, t: a + (b - a) * t[..., None]
near = lambda x, period: np.abs((x + period / 2) % period - period / 2)  # jarak ke garis kelipatan terdekat


# ---------- Relief: tiap fungsi mengembalikan (tinggi m, warna sRGB) ----------
def plester(w, h):
    x, y = grid(w, h)
    streak = noise(3, 10, 3, (1, 1)) * 0.4 + noise(4, 2, 4, (9, 1)) * 0.6  # bekas aliran hujan
    v = 0.985 - 0.07 * np.clip(streak - 0.45, 0, 1) - 0.05 * noise(5, 3) - 0.03 * noise(6, 60, 2)
    return noise(7, 60, 2) * 0.004, grey(v)


def seng(w, h):
    """Atap seng gelombang trapesium: rusuk searah kemiringan, sambungan lembar melintang."""
    x, y = grid(w, h)
    d = near(x, 0.4)
    rib = np.clip((0.075 - d) / 0.035, 0, 1)
    small = np.clip((0.02 - near(x + 0.2, 0.4)) / 0.012, 0, 1) * 0.25
    lap = np.clip(1 - y / h, 0, 1) * 0.03
    side = np.exp(-(((d - 0.085) / 0.022) ** 2))  # kaki rusuk selalu lebih gelap: tempat debu dan bayangan
    v = 0.97 - 0.10 * noise(11, 3, 5, (3, 1)) - 0.03 * noise(12, 40, 2) - 0.12 * (np.abs(y - 0.02) < 0.025) - 0.26 * side + 0.03 * rib
    return (rib + small) * 0.075 + lap, grey(v)


def genteng(w, h):
    """Genteng metal bergelombang: tiap baris menumpang baris di bawahnya."""
    x, y = grid(w, h)
    row, tile = h / 6, w / 8
    j, t = np.floor(y / row), (y % row) / row
    wave = np.abs(np.cos(math.pi * x / tile))  # 1 di punggung genteng, 0 di lekukan
    z = 0.05 * (1 - t) + 0.035 * wave**0.7
    v = per_cell(21, np.floor(x / tile + 0.5) % 8, j, 0.9, 1.0) - 0.12 * noise(22, 3) - 0.25 * np.clip(0.45 - wave, 0, 1) - 0.16 * np.clip((t - 0.8) * 5, 0, 1)
    return z, grey(v)


def beton(w, h):
    """Dak beton: noda air dan lumut seperti atap datar di foto udara."""
    n, m = noise(31, 3, 6), noise(32, 5, 6)
    v = 0.95 - 0.34 * np.clip((n - 0.5) * 3, 0, 1) - 0.2 * np.clip((m - 0.6) * 4, 0, 1) - 0.06 * noise(33, 70, 2)
    x, y = grid(w, h)
    joint = np.minimum(near(x, w / 3), near(y, h / 3)) < 0.03
    return noise(35, 60, 2) * 0.01 - joint * 0.03, mix(np.array([1, 0.985, 0.955]), np.array([0.42, 0.42, 0.4]), np.clip(1 - v, 0, 1))


def lantai(w, h):
    """Halaman cor beton: pelat 4 m yang terangnya sedikit berbeda, celah muai, dan noda tanah tipis."""
    x, y = grid(w, h)
    pelat = np.random.default_rng(7).uniform(-0.015, 0.015, (3, 3))[(y / 4).astype(int) % 3, (x / 4).astype(int) % 3]
    celah = np.clip((0.035 - np.minimum(near(x, 4), near(y, 4))) / 0.02, 0, 1)
    noda = np.clip((noise(38, 4, 6) - 0.5) * 2.2, 0, 1)
    v = np.clip(0.95 + pelat - 0.05 * noise(36, 60, 2) - 0.2 * celah, 0, 1)
    return noise(37, 80, 2) * 0.006 - celah * 0.02, mix(grey(v), np.array([0.8, 0.73, 0.62]), 0.35 * noda)


def kisi(w, h):
    """Panel kerawang putih: jeruji tegak, datar, dan diagonal membentuk bintang."""
    x, y = grid(w, h)
    c, s = w / 4, math.sqrt(0.5)
    bar = np.minimum.reduce([near(x, c) * 0.8, near(y, c) * 0.8, near(x + y, c) * s, near(x - y, c) * s])
    solid = np.clip((0.042 - bar) / 0.008, 0, 1)
    ring = np.hypot(near(x, c), near(y, c)) < 0.12
    solid = np.maximum(solid, ring)
    return solid * 0.22, mix(hexa("#59646b"), hexa("#f7f8f8"), solid) * (1 - 0.05 * noise(41, 4))[..., None]


def kayu(w, h):
    """Bilah kayu tegak dengan celah gelap (menara Fakultas Teknik, sirip FISIP)."""
    x, y = grid(w, h)
    p = w / 8
    i, t = np.floor(x / p), (x % p) / p
    slat = np.clip((0.36 - np.abs(t - 0.5)) / 0.03, 0, 1)
    grain = noise(51, 24, 3, (3, 1)) * 0.6 + noise(52, 3, 3, (12, 1)) * 0.4
    tone = mix(hexa("#7a4a30"), hexa("#b07a52"), np.clip(grain * 0.7 + per_cell(53, i, i * 0, 0, 0.4), 0, 1))
    return slat * 0.16, mix(hexa("#2c201b"), tone, slat)


def bata(w, h):
    """Bata tempel cokelat kemerahan FISIP, sebagian menonjol."""
    x, y = grid(w, h)
    bh, bw = h / 24, w / 8
    j = np.floor(y / bh)
    xs = x + (j % 2) * bw / 2
    i = np.floor(xs / bw) % 8
    edge = np.minimum(near(xs, bw), near(y, bh))
    solid = np.clip((edge - 0.006) / 0.004, 0, 1)
    out = (i.astype(int) + j.astype(int) * 3) % 5 == 0
    tone = mix(hexa("#93513c"), hexa("#b4745a"), per_cell(61, i, j, 0, 1)) * (1 - 0.18 * noise(62, 8))[..., None]
    return solid * (0.02 + out * 0.035), mix(hexa("#cbb7a6"), tone, solid)


def pane(u, v, seed, i=0, j=0, dark="#2f5563", light="#9cc6d2"):
    """Kaca: gradasi langit, pantulan awan, dan beda rona per lembar."""
    n = noise(seed, 3, 4, (1, 2))
    t = np.clip(0.18 + 0.45 * v + 0.35 * np.clip((n - 0.45) * 2.4, 0, 1) + per_cell(seed + 1, np.asarray(i) + 0 * u, np.asarray(j) + 0 * u, -0.16, 0.16), 0, 1)
    return mix(hexa(dark), hexa(light), t)


def kaca(w, h):
    """Dinding kaca dengan rangka aluminium putih (FEB, perpustakaan)."""
    x, y = grid(w, h)
    px, py = w / 4, h / 3
    bar = np.minimum(near(x, px) - 0.035, near(y, py) - 0.035)
    solid = np.clip(-bar / 0.01, 0, 1)
    glass = pane(x / w, (y % py) / py, 71, np.floor(x / px), np.floor(y / py))
    return solid * 0.08, mix(glass, hexa("#eef2f3"), solid)


def bukaan(w, h):
    """Empat bukaan dalam satu gambar 2×2: rumah | teknik di atas, bilah | pintu di bawah."""
    x, y = grid(2, 2)
    s, t, right, top = x % 1, y % 1, x >= 1, y >= 1
    z, rgb = np.zeros((N, N)), np.zeros((N, N, 3))
    border = np.minimum.reduce([s, 1 - s, t, 1 - t])

    def put(where, height, color):
        z[where], rgb[where] = height[where], np.broadcast_to(color, rgb.shape)[where]

    def framed(solid, glass, color):
        k = np.clip(solid / 0.008, 0, 1)
        return k * 0.05, mix(glass, hexa(color), k)

    # Jendela rumah: tiga daun putih berkotak kecil.
    leaf = (s * 3) % 1
    bars = np.maximum.reduce([0.045 - border, 0.055 / 3 - np.minimum(leaf, 1 - leaf) / 3, 0.008 - near(leaf / 3, 1 / 6), 0.008 - near(t, 0.25)])
    put(top & ~right, *framed(bars, pane(s, t, 81, np.floor(s * 3), 0, "#24343a", "#6f8c95"), "#f8f8f4"))
    # Jendela aluminium gelap gedung jurusan: tiga lembar dan ventilasi di atas.
    bars = np.maximum.reduce([0.03 - border, 0.012 - near(s, 1 / 3), 0.014 - np.abs(t - 0.74)])
    put(top & right, *framed(bars, pane(s, t, 83, np.floor(s * 3), t > 0.74, "#1c2a31", "#5f7f8c"), "#3b4448"))
    # Kisi-kisi datar putih Fakultas Hukum.
    k = (t * 13) % 1
    put(~top & ~right, np.where(border < 0.05, 0.12, (1 - k) * 0.1 * (k < 0.72)),
        np.where((border < 0.05)[..., None], hexa("#fbfaf5"), np.where((k < 0.72)[..., None], hexa("#f4f3ee"), hexa("#56646b"))))
    # Pintu kaca dua daun.
    bars = np.maximum.reduce([0.035 - border, 0.018 - np.abs(s - 0.5), 0.02 - np.abs(t - 0.78), 0.012 - np.abs(s - 0.25) - (t < 0.78), 0.012 - np.abs(s - 0.75) - (t < 0.78)])
    handle = (np.abs(np.abs(s - 0.5) - 0.05) < 0.008) & (np.abs(t - 0.38) < 0.07)
    hz, hc = framed(np.maximum(bars, handle * 0.02), pane(s, t, 85, np.floor(s * 2), 0, "#22343b", "#7f9ea8"), "#e9ecec")
    put(~top & right, hz, hc)
    return z * 0.6, rgb


def rumput(w, h):
    """Detail rumput: abu-abu di sekitar 1 supaya bisa dikalikan dengan warna tanah."""
    v = 0.62 + 0.36 * noise(91, 48, 3) + 0.12 * noise(92, 6, 4)
    dry = np.clip((noise(93, 9, 4) - 0.5) * 2, 0, 1)
    return noise(94, 60, 2) * 0.12, mix(np.array([0.97, 1.0, 0.9]), np.array([1.0, 0.95, 0.78]), dry) * np.clip(v, 0, 1)[..., None]


def aspal(w, h):
    v = 0.86 + 0.12 * noise(95, 90, 2) - 0.14 * np.clip((noise(96, 3, 5) - 0.55) * 3, 0, 1)
    return noise(97, 120, 1) * 0.01, grey(v)


TILES = {  # nama: (relief, lebar m, tinggi m, piksel); ukuran meter sama dengan TILE di gedung.py
    "plester": (plester, 4, 4, 512),
    "seng": (seng, 3.2, 3.2, 512),
    "genteng": (genteng, 2.4, 2.4, 512),
    "beton": (beton, 12, 12, 512),
    "lantai": (lantai, 12, 12, 1024),
    "kisi": (kisi, 2.4, 2.4, 512),
    "kayu": (kayu, 2.4, 2.4, 512),
    "bata": (bata, 2.4, 2.4, 512),
    "kaca": (kaca, 4.8, 4.8, 512),
    "bukaan": (bukaan, 2, 2, 1024),
    "rumput": (rumput, 16, 16, 512),
    "aspal": (aspal, 8, 8, 512),
}


def jaring(px=256, n=8):
    """Kawat harmonika berlapis jaring tipis: putih, bentuknya di kanal alfa. Tidak perlu dirender."""
    x, y = np.meshgrid(np.arange(px) / px, np.arange(px) / px)
    wire = np.minimum(near((x + y) * n, 1), near((x - y) * n, 1))
    simpan("jaring", np.dstack([np.ones((px, px, 3)), 0.16 + 0.7 * np.clip((0.1 - wire) / 0.06, 0, 1)]))


def kanstin(px=64):
    """Kanstin parkir bercat kuning dan hitam bergantian tiap setengah meter. Tidak perlu dirender."""
    kuning, hitam = ([int(h[i : i + 2], 16) / 255 for i in (1, 3, 5)] for h in ("#e2c04a", "#35342f"))
    warna = np.where(np.arange(px)[:, None] < px / 2, kuning, hitam)
    simpan("kanstin", np.dstack([np.broadcast_to(warna, (px, px, 3)), np.ones((px, px))]))


def simpan(name, rgba):
    im = bpy.data.images.new(name, rgba.shape[1], rgba.shape[0], alpha=True)
    im.pixels.foreach_set(rgba.astype(np.float32).ravel())
    im.filepath_raw, im.file_format = f"{OUT}/{name}.png", "PNG"
    im.save()


def render(name):
    make, w, h, px = TILES[name]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    z, rgb = make(w, h)
    z = np.broadcast_to(z, (N, N)).astype(float)
    # Relief satu ubin; sisi terakhir mengulang sisi pertama supaya salinannya menyambung.
    k = np.arange(N + 1) % N
    zz, cc = z[np.ix_(k, k)], np.clip(rgb, 0, 1)[np.ix_(k, k)]
    cc = np.where(cc <= 0.04045, cc / 12.92, ((cc + 0.055) / 1.055) ** 2.4)  # sRGB ke linear
    gx, gy = np.meshgrid(np.arange(N + 1) * w / N, np.arange(N + 1) * h / N)
    a = (np.arange(N)[:, None] * (N + 1) + np.arange(N)[None, :]).ravel()
    faces = np.stack([a, a + 1, a + N + 2, a + N + 1], 1)
    me = bpy.data.meshes.new(name)
    me.vertices.add((N + 1) ** 2)
    me.vertices.foreach_set("co", np.stack([gx, gy, zz], 2).astype(np.float32).ravel())
    me.loops.add(faces.size)
    me.loops.foreach_set("vertex_index", faces.ravel().astype(np.int32))
    me.polygons.add(len(faces))
    me.polygons.foreach_set("loop_start", (np.arange(len(faces)) * 4).astype(np.int32))
    me.update()
    col = me.color_attributes.new("warna", "FLOAT_COLOR", "POINT")
    col.data.foreach_set("color", np.concatenate([cc, np.ones((N + 1, N + 1, 1))], 2).astype(np.float32).ravel())
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    n.clear()
    attr, dif, out = n.new("ShaderNodeVertexColor"), n.new("ShaderNodeBsdfDiffuse"), n.new("ShaderNodeOutputMaterial")
    attr.layer_name = "warna"
    l.new(attr.outputs[0], dif.inputs[0])
    l.new(dif.outputs[0], out.inputs[0])
    me.materials.append(m)
    repeat = range(1) if name == "bukaan" else range(-1, 2)
    for i in repeat:
        for j in repeat:
            o = bpy.data.objects.new(f"{name}{i}{j}", me)
            o.location = (i * w, j * h, 0)
            s.collection.objects.link(o)
    world = bpy.data.worlds.new("rata")
    world.use_nodes = True
    next(n for n in world.node_tree.nodes if n.type == "BACKGROUND").inputs[0].default_value = (1, 1, 1, 1)
    s.world = world
    cam = bpy.data.objects.new("kamera", bpy.data.cameras.new("kamera"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", w
    cam.location = (w / 2, h / 2, 10)
    s.collection.objects.link(cam)
    s.camera = cam
    s.render.engine = "CYCLES"
    s.cycles.device, s.cycles.samples, s.cycles.use_denoising = "CPU", 48, True
    s.cycles.max_bounces = 2
    s.render.threads_mode, s.render.threads = "FIXED", max(1, (os.cpu_count() or 8) - 6)
    s.render.resolution_x = s.render.resolution_y = px
    s.view_settings.view_transform = "Standard"
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    s.render.filepath = f"{OUT}/{name}.png"
    bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    for name in sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [*TILES, "jaring", "kanstin"]:
        {"jaring": jaring, "kanstin": kanstin}.get(name, lambda: render(name))()
