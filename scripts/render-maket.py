# Membangun kampus di Blender 5.x dari assets/scene.json + assets/tanah.png dan merender aset landing page.
# Bukit Indah kecuali KAMPUS=reuleut: gedungnya dari gedung_reuleut.py, datanya assets/scene-reuleut.json + tanah-reuleut.png.
#   node scripts/export-scene.ts bukit-indah && python scripts/paint-ground.py
#   blender -b --factory-startup -P scripts/tekstur.py        (sekali saja, tekstur gedung)
#   blender -b -P scripts/render-maket.py -- <tugas> <folder keluaran> [frame awal] [frame akhir]
# Tugas: hero, hero-tegak (frame video), tempat (gambar potret), maket:<id> (frame putar), kampus (maket utuh),
# glb (model untuk /tour dan /peta; argumen berikutnya nama berkas, misalnya kampus.v1), uji:<id>[:<azimut>[:<tinggi>]] (satu gedung dari dekat, untuk memeriksa), cek (bidang bertumpuk yang bisa berkedip).
# Koordinat data (x timur, z selatan) menjadi Blender (x, -z), 1 unit = 1 m.
import json, math, os, random, sys

import bmesh
import bpy
from mathutils import Vector, noise

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, f"{ROOT}/scripts")
import gedung, gedung_reuleut  # noqa: E402  (berkas di folder yang sama; Blender tidak menambahkannya ke sys.path)
from gedung import Mesh, frame, rgb  # noqa: E402

VARIAN = "-reuleut" if os.environ.get("KAMPUS") == "reuleut" else ""
kampus = gedung_reuleut if VARIAN else gedung
S = json.load(open(f"{ROOT}/assets/scene{VARIAN}.json", encoding="utf8"))
G = S["grid"]


# ---------- Tanah ----------
def height(x, z):
    """Sama dengan heightAt di lib/terrain.ts."""
    fx, fz = (x - G["x0"]) / G["cell"], (z - G["z0"]) / G["cell"]
    if fx < 0 or fz < 0 or fx >= G["nx"] - 1 or fz >= G["nz"] - 1:
        return 0.0
    i, j = int(fx), int(fz)
    u, v = fx - i, fz - j
    at = lambda c, r: G["h"][r * G["nx"] + c]
    if u + v <= 1:
        return at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * v
    return at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - v)


gedung_reuleut.tanah = height


# ---------- Bahan ----------
HAZE = "#d6e6ef"  # --color-sky


def haze_group():
    """Kabut jarak: warna memudar ke langit supaya tepi hutan menyatu dengan cakrawala. Dimatikan untuk maket."""
    g = bpy.data.node_groups.new("Kabut", "ShaderNodeTree")
    g.interface.new_socket("Shader", in_out="INPUT", socket_type="NodeSocketShader")
    g.interface.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    n, l = g.nodes, g.links
    i, o, cam, mr = n.new("NodeGroupInput"), n.new("NodeGroupOutput"), n.new("ShaderNodeCameraData"), n.new("ShaderNodeMapRange")
    mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 320, 1500
    mr.interpolation_type = "SMOOTHSTEP"
    k = n.new("ShaderNodeMath")
    k.name, k.operation = "jumlah", "MULTIPLY"
    k.inputs[1].default_value = 1.0
    em, mix = n.new("ShaderNodeEmission"), n.new("ShaderNodeMixShader")
    em.inputs["Color"].default_value = rgb(HAZE)
    l.new(cam.outputs["View Distance"], mr.inputs["Value"])
    l.new(mr.outputs["Result"], k.inputs[0])
    l.new(k.outputs[0], mix.inputs[0])
    l.new(i.outputs[0], mix.inputs[1])
    l.new(em.outputs[0], mix.inputs[2])
    l.new(mix.outputs[0], o.inputs[0])
    return g


def material(name, color, rough=0.85, metal=0.0, vary=0.0, scale=0.08, image=None):
    """Bahan matte; `vary` menambah variasi terang-gelap halus, `image` memakai tekstur tanah."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value, b.inputs["Metallic"].default_value = rough, metal
    b.inputs["Base Color"].default_value = rgb(color)
    src = None
    if image:
        t = n.new("ShaderNodeTexImage")
        t.image = bpy.data.images.load(image, check_existing=True)
        src = t.outputs["Color"]
    if vary:
        tc, nz, mr = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMapRange")
        nz.inputs["Scale"].default_value, nz.inputs["Detail"].default_value = scale, 6
        mr.inputs["From Min"].default_value, mr.inputs["From Max"].default_value = 0.3, 0.7
        mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = 1 - vary, 1 + vary
        hsv = n.new("ShaderNodeHueSaturation")
        hsv.inputs["Color"].default_value = rgb(color)
        l.new(tc.outputs["Position"], nz.inputs["Vector"])
        l.new(nz.outputs[0], mr.inputs["Value"])
        l.new(mr.outputs["Result"], hsv.inputs["Value"])
        if src:
            l.new(src, hsv.inputs["Color"])
        src = hsv.outputs["Color"]
    if src:
        l.new(src, b.inputs["Base Color"])
    wrap(m)
    return m


def wrap(m):
    n, l = m.node_tree.nodes, m.node_tree.links
    h = n.new("ShaderNodeGroup")
    h.node_tree = bpy.data.node_groups["Kabut"]
    out = n["Material Output"]
    l.new(n["Principled BSDF"].outputs[0], h.inputs[0])
    l.new(h.outputs[0], out.inputs["Surface"])


def strata_material(scale=0.3):
    """Tepi maket: lembar gabus bertumpuk, seperti maket kontur arsitek."""
    m = material("lapis", "#c39a69", 0.75)
    n, l = m.node_tree.nodes, m.node_tree.links
    g, w, r = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeTexWave"), n.new("ShaderNodeValToRGB")
    w.bands_direction = "Z"
    w.name, w.inputs["Scale"].default_value = "lembar", scale
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = rgb("#9c7344"), rgb("#cda676")
    r.color_ramp.elements[1].position = 0.25
    l.new(g.outputs["Position"], w.inputs["Vector"])
    l.new(w.outputs[1], r.inputs[0])
    l.new(r.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    return m


def leaf_material():
    m = bpy.data.materials.new("daun")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    info, ramp = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].color, e[1].color = rgb("#2f6a2c"), rgb("#7fa84a")
    e.new(0.55).color = rgb("#4c8a38")
    b = n["Principled BSDF"]
    b.inputs["Roughness"].default_value = 0.95
    l.new(info.outputs["Random"], ramp.inputs[0])
    l.new(ramp.outputs[0], b.inputs["Base Color"])
    wrap(m)
    return m


ROUGH = {"plester": 0.85, "seng": 0.45, "genteng": 0.6, "beton": 0.95, "kisi": 0.7, "kayu": 0.7, "bata": 0.9, "kaca": 0.08, "bukaan": 0.25}


def ground_material():
    """Lukisan tanah dikali butiran rumput atau aspal, dengan bercak rumput kering yang tidak berulang."""
    m = material("tanah", "#ffffff", 0.95, image=f"{ROOT}/assets/tanah{VARIAN}.png")
    n, l = m.node_tree.nodes, m.node_tree.links
    b, paint = n["Principled BSDF"], next(x for x in n if x.type == "TEX_IMAGE")
    geo, hsv, green = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateColor"), n.new("ShaderNodeMath")
    hsv.mode, green.operation, green.inputs[1].default_value = "HSV", "GREATER_THAN", 0.3
    l.new(paint.outputs["Color"], hsv.inputs[0])
    l.new(hsv.outputs[1], green.inputs[0])

    def tile(name, metres):
        s, t = n.new("ShaderNodeVectorMath"), n.new("ShaderNodeTexImage")
        s.operation, s.inputs[3].default_value = "SCALE", 1 / metres
        t.image = bpy.data.images.load(f"{ROOT}/assets/tekstur/{name}.png", check_existing=True)
        l.new(geo.outputs["Position"], s.inputs[0])
        l.new(s.outputs[0], t.inputs[0])
        return t.outputs["Color"]

    def mix(fac, a, b2, mode="MIX"):
        x = n.new("ShaderNodeMix")
        x.data_type, x.blend_type = "RGBA", mode
        for socket, value in zip([x.inputs[0]] + [i for i in x.inputs if i.type == "RGBA"], (fac, a, b2)):
            if hasattr(value, "links"):
                l.new(value, socket)
            else:
                socket.default_value = value
        return next(o for o in x.outputs if o.type == "RGBA")

    spot, ramp, dry = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeMath")
    spot.inputs["Scale"].default_value, spot.inputs["Detail"].default_value = 0.028, 7
    ramp.inputs["From Min"].default_value, ramp.inputs["From Max"].default_value, ramp.inputs["To Max"].default_value = 0.46, 0.72, 0.55
    dry.operation = "MULTIPLY"
    l.new(geo.outputs["Position"], spot.inputs["Vector"])
    l.new(spot.outputs[0], ramp.inputs["Value"])
    l.new(ramp.outputs["Result"], dry.inputs[0])
    l.new(green.outputs[0], dry.inputs[1])
    color = mix(dry.outputs[0], paint.outputs["Color"], rgb("#b3a672"))
    detail = mix(green.outputs[0], tile("aspal", 8), tile("rumput", 16))
    l.new(mix(1.0, color, detail, "MULTIPLY"), b.inputs["Base Color"])
    return m


def texture(name, haze=True):
    """Bahan gedung: tekstur dari scripts/tekstur.py dikali warna titik, susunan yang juga dimengerti pengekspor glTF."""
    m = bpy.data.materials.new(f"t-{name}")
    m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b, t, c, x = n["Principled BSDF"], n.new("ShaderNodeTexImage"), n.new("ShaderNodeVertexColor"), n.new("ShaderNodeMix")
    t.image = bpy.data.images.load(f"{ROOT}/assets/tekstur/{name}.png", check_existing=True)
    c.layer_name = "warna"
    x.data_type, x.blend_type = "RGBA", "MULTIPLY"
    x.inputs[0].default_value = 1.0
    l.new(t.outputs["Color"], next(i for i in x.inputs if i.type == "RGBA" and i.name == "A"))
    l.new(c.outputs["Color"], next(i for i in x.inputs if i.type == "RGBA" and i.name == "B"))
    l.new(next(o for o in x.outputs if o.type == "RGBA"), b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = ROUGH[name]
    m.use_backface_culling = True  # satu sisi, sama seperti di three.js
    if haze:
        wrap(m)
    return m


def buildings(M, inside=lambda x, z: True):
    """Semua gedung yang seluruh denahnya memenuhi `inside`."""
    whole_in = lambda blocks: all(inside(x, z) for b in blocks if b["h"] > 0 for x, z in b["pts"])
    for l in S["locations"]:
        if any(b["h"] > 0 for b in l["blocks"]) and whole_in(l["blocks"]):
            kampus.lokasi(M, l)
    for b in S["scenery"]:
        if whole_in([b]):
            kampus.lain(M, b)


def person(M, x, z, y, a):
    """Figur skala maket: putih polos, tanpa ciri siapa pun."""
    r = lambda w, d: [(x + math.cos(a) * u - math.sin(a) * v, z + math.sin(a) * u + math.cos(a) * v) for u, v in ((-w, -d), (w, -d), (w, d), (-w, d))]
    M.prism(r(0.17, 0.11), y, y + 0.85, "figur")
    M.prism(r(0.25, 0.14), y + 0.85, y + 1.45, "figur")
    M.prism(r(0.12, 0.12), y + 1.5, y + 1.75, "figur")


# ---------- Pohon ----------
def tree_meshes(leaf, bark):
    out = []
    for k in range(5):
        rnd = random.Random(k + 7)
        bm = bmesh.new()
        blobs = [(0, 0, 0, 1.0)] + [
            (math.cos(t) * 0.62, math.sin(t) * 0.62, rnd.uniform(-0.25, 0.3), rnd.uniform(0.5, 0.72))
            for t in (rnd.uniform(0, 1) + i * 2 * math.pi / 5 for i in range(5))
        ]
        for x, y, z, r in blobs:
            for v in bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r)["verts"]:
                d = noise.noise(v.co * 2.6 + Vector((k * 9, x * 5, y * 5))) * 0.3
                v.co = v.co * (1 + d) + Vector((x, y, z))
                v.co = Vector((v.co.x * 2.6, v.co.y * 2.6, v.co.z * 2.2 + 4.7))
        for f in bm.faces:
            f.material_index = 0
        t = bmesh.ops.create_cone(bm, cap_ends=False, segments=7, radius1=0.3, radius2=0.16, depth=4.4)["verts"]
        for v in t:
            v.co.z += 1.9
        for f in {f for v in t for f in v.link_faces}:
            f.material_index = 1
        me = bpy.data.meshes.new(f"pohon-{k}")
        bm.to_mesh(me)
        bm.free()
        me.materials.append(leaf)
        me.materials.append(bark)
        out.append(me)
    return out


# ---------- Adegan ----------
def reset():
    for group in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.node_groups, bpy.data.collections, bpy.data.lights, bpy.data.cameras, bpy.data.worlds, bpy.data.images):
        for item in list(group):
            group.remove(item)
    haze_group()
    mats = {
        "tanah": ground_material(),
        "jauh": material("jauh", "#86a95f", 0.95, vary=0.1, scale=0.05),
        "putih": material("putih", "#f6f3ea", 0.7),
        "kusen": material("kusen", "#fbfaf6", 0.6),
        "pelataran": material("pelataran", "#d6d0c3", 0.9),
        "figur": material("figur", "#fbf7ee", 0.6),
        "kayu": material("kayu", "#d8b98c", 0.55, vary=0.08, scale=0.4),
        "lapis": strata_material(),
        "batang": material("batang", "#6b4f3a", 0.9),
    }
    for name in ROUGH:
        mats[f"t-{name}"] = texture(name)
    return mats, tree_meshes(leaf_material(), mats["batang"])


def terrain(name, coll, mats, keep=None):
    """Mesh tanah dari grid; `keep(x, z)` membatasi sel yang dipakai."""
    nx, nz, c = G["nx"], G["nz"], G["cell"]
    v = [(G["x0"] + i * c, -(G["z0"] + j * c), G["h"][j * nx + i]) for j in range(nz) for i in range(nx)]
    f = []
    for j in range(nz - 1):
        for i in range(nx - 1):
            if keep and not keep(G["x0"] + (i + 0.5) * c, G["z0"] + (j + 0.5) * c):
                continue
            a = j * nx + i
            f += [(a, a + nx, a + 1), (a + 1, a + nx, a + nx + 1)]
    return ground_object(name, v, f, coll, mats)


def ground_object(name, v, f, coll, mats):
    me = bpy.data.meshes.new(name)
    me.from_pydata(v, [], f)
    uv = me.uv_layers.new(name="UVMap")
    W, H = (G["nx"] - 1) * G["cell"], (G["nz"] - 1) * G["cell"]
    for loop in me.loops:
        x, y, _ = v[loop.vertex_index]
        uv.data[loop.index].uv = ((x - G["x0"]) / W, 1 - (-y - G["z0"]) / H)
    me.materials.append(mats["tanah"])
    me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    coll.objects.link(o)
    return o


def plant(trees, meshes, coll):
    for i, t in enumerate(trees):
        o = bpy.data.objects.new(f"p{i}", meshes[int(t["tint"] * 997) % len(meshes)])
        o.location = (t["x"], -t["z"], t["y"] - 0.3)
        o.scale = (t["s"],) * 3
        o.rotation_euler.z = t["tint"] * 2 * math.pi
        coll.objects.link(o)


def props(M):
    """Net dan gawang supaya lapangan terbaca sebagai lapangan."""
    for l in S["locations"]:
        for b in l["blocks"] if l["id"] in ("sport-center", "lapangan-voli") else []:
            cx, cz, ux, uz, L, B = frame([tuple(p) for p in b["pts"]])
            at = lambda u, v: (cx + u * ux - v * uz, cz + u * uz + v * ux)
            bar = lambda u0, v0, u1, v1, w, y0, y1, m: M.prism(
                [at(u0 - w, v0 - w), at(u1 + w, v0 - w), at(u1 + w, v1 + w), at(u0 - w, v1 + w)], b["y"] + y0, b["y"] + y1, m)
            if l["id"] == "sport-center":
                for s in (-1, 1):
                    u = s * (L / 2 - 4)
                    bar(u, -3.7, u, -3.7, 0.09, 0, 2.5, "kusen"), bar(u, 3.7, u, 3.7, 0.09, 0, 2.5, "kusen")
                    bar(u, -3.7, u, 3.7, 0.09, 2.4, 2.58, "kusen")
            else:
                for c, w in [(-B / 4, B / 4), (B / 4, B / 4)] if B >= 28 else [(0, B / 2)]:
                    e = w - 1.2
                    bar(0, c - e, 0, c - e, 0.06, 0, 1.3, "batang"), bar(0, c + e, 0, c + e, 0.06, 0, 1.3, "batang")
                    bar(0, c - e, 0, c + e, 0.02, 0.35, 1.05, "kusen")


def people(M, seed, x, z, r, n):
    rnd = random.Random(seed)
    for _ in range(n):
        a, d = rnd.uniform(0, 6.28), r * math.sqrt(rnd.random())
        px, pz = x + math.cos(a) * d, z + math.sin(a) * d
        person(M, px, pz, height(px, pz) + 0.02, rnd.uniform(0, 6.28))
        if rnd.random() < 0.5:  # sebagian berdua
            person(M, px + 0.7, pz + 0.2, height(px + 0.7, pz + 0.2) + 0.02, rnd.uniform(0, 6.28))


def collection(name):
    c = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(c)
    return c


def campus_scene(mats, trees, crowd=False):
    c = collection("kampus")
    terrain("tanah", c, mats)
    x0, z0 = G["x0"] + 2, G["z0"] + 2
    x1, z1 = x0 + (G["nx"] - 1) * G["cell"] - 4, z0 + (G["nz"] - 1) * G["cell"] - 4
    far = Mesh()
    R = 2600
    P = lambda x, z: (x, -z, -0.05)
    for q in ([(-R, -R), (R, -R), (R, z0), (-R, z0)], [(-R, z1), (R, z1), (R, R), (-R, R)], [(-R, z0), (x0, z0), (x0, z1), (-R, z1)], [(x1, z0), (R, z0), (R, z1), (x1, z1)]):
        far.face([P(*p) for p in q[::-1]], "jauh")
    far.build("dataran", c, mats)
    M = Mesh()
    buildings(M)
    props(M)
    if crowd:
        for i, l in enumerate(S["locations"]):
            people(M, i, l["view"]["x"], l["view"]["z"], 9, 4)
    M.build("gedung", c, mats)
    plant(S["trees"], trees, c)
    # Hutan di luar grid data supaya cakrawala tidak gundul; bukan data lapangan, hanya latar.
    rnd = random.Random(3)
    extra = []
    while len(extra) < 2600:
        x, z = rnd.uniform(-1300, 1300), rnd.uniform(-1300, 1400)
        if x0 - 5 < x < x1 + 5 and z0 - 5 < z < z1 + 5 or noise.noise(Vector((x / 130, z / 130, 0))) < -0.05:
            continue
        s = rnd.uniform(1.0, 1.7)
        extra.append(dict(x=x, z=z, y=0, s=s, tint=rnd.random()))
    plant(extra, trees, c)


def light(sun_dir, sun=3.2, sky=1.0, soft=1.2, parent=None):
    d = bpy.data.lights.new("matahari", "SUN")
    d.energy, d.angle, d.color = sun, math.radians(soft), rgb("#fff1da")[:3]
    o = bpy.data.objects.new("matahari", d)
    o.rotation_euler = Vector(sun_dir).to_track_quat("Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)
    o.parent = parent
    w = bpy.data.worlds.new("langit")
    bpy.context.scene.world = w
    w.use_nodes = True
    n, l = w.node_tree.nodes, w.node_tree.links
    tc, sep, ramp = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeValToRGB")
    e = ramp.color_ramp.elements
    e[0].position, e[0].color = 0.0, rgb(HAZE)
    e[1].position, e[1].color = 0.55, rgb("#a8cbe3")
    l.new(tc.outputs["Generated"], sep.inputs[0])
    l.new(sep.outputs["Z"], ramp.inputs[0])
    l.new(ramp.outputs[0], n["Background"].inputs["Color"])
    # Kamera melihat langit seterang kabut supaya cakrawala menyatu; `sky` hanya mengatur cahaya sekitarnya.
    path, mr = n.new("ShaderNodeLightPath"), n.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value, mr.inputs["To Max"].default_value = sky, 1.0
    l.new(path.outputs["Is Camera Ray"], mr.inputs["Value"])
    l.new(mr.outputs["Result"], n["Background"].inputs["Strength"])
    return o


def camera(lens=35):
    c = bpy.data.objects.new("kamera", bpy.data.cameras.new("kamera"))
    c.data.lens, c.data.clip_start, c.data.clip_end = lens, 0.5, 6000
    bpy.context.scene.collection.objects.link(c)
    bpy.context.scene.camera = c
    return c


def look(cam, eye, target):
    cam.location = eye
    cam.rotation_euler = (Vector(target) - Vector(eye)).to_track_quat("-Z", "Y").to_euler()


def output(w, h, engine="BLENDER_EEVEE", samples=16, alpha=False):
    s = bpy.context.scene
    s.render.engine = engine
    s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = w, h, 100
    s.render.film_transparent = alpha
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    s.view_settings.view_transform = "Standard"
    s.render.fps = 30
    if engine == "CYCLES":
        s.cycles.samples, s.cycles.use_denoising, s.cycles.device = samples, True, "CPU"
        s.cycles.max_bounces, s.cycles.use_persistent_data = 4, True
        s.render.threads_mode, s.render.threads = "FIXED", max(1, (os.cpu_count() or 8) - 4)
    else:
        s.eevee.taa_render_samples = samples
        s.eevee.use_shadows = True
        s.eevee.use_raytracing = False


# ---------- Tugas render ----------
MORNING = (0.72, -0.34, 0.52)  # matahari pagi dari timur-tenggara
SHOT = 4.8  # detik per shot; 0,6 detik di tiap ujung dipakai untuk transisi di FilmCraft
FPS = 24
# Tiap shot: posisi kamera awal dan akhir, lalu titik yang dilihat awal dan akhir (x, z data, m di atas tanah tengah kampus).
SHOTS = [
    dict(eye=((-300, 330, 96), (-335, 262, 96)), aim=((-20, 60), (0, 40)), pins=["gku-c", "aula", "fakultas-hukum", "teknik-mesin"]),
    dict(eye=((92, 560, 92), (50, 545, 88)), aim=((10, 200), (0, 190)), pins=["fisip", "teknik-elektro", "fakultas-teknik", "teknik-mesin"]),
    dict(eye=((520, 215, 104), (528, 140, 100)), aim=((190, 45), (190, 40)), pins=["fakultas-hukum", "rektorat", "gku-c", "fisip"]),
]


def horizon_aim(cam, eye, aim, horizon):
    """Arahkan kamera ke `aim` dengan cakrawala di `horizon` (0..1 dari tepi atas); langit di atasnya kosong untuk judul."""
    dx, dy = aim[0] - eye[0], -aim[1] + eye[1]
    r = bpy.context.scene.render
    ratio = r.resolution_y / r.resolution_x
    half = (cam.data.sensor_width / 2 / cam.data.lens) * (ratio if ratio < 1 else 1)
    pitch = math.atan((2 * horizon - 1) * half)
    d = math.hypot(dx, dy)
    e = (eye[0], -eye[1], eye[2])
    look(cam, e, (e[0] + dx, e[1] + dy, e[2] + math.tan(pitch) * d))


def pin_point(id):
    """Titik berat luas gedung tanpa plazanya (h = 0); rata-rata sudut meleset jika sudutnya menumpuk di satu sisi."""
    blocks = [b for l in S["locations"] if l["id"] == id for b in l["blocks"] if b["h"]]
    area = x = z = 0
    for b in blocks:
        edges = [(p[0] * q[1] - q[0] * p[1], p, q) for p, q in zip(b["pts"], b["pts"][1:] + b["pts"][:1])]
        sign = math.copysign(1, sum(k for k, _, _ in edges))
        area += sum(k for k, _, _ in edges) * sign / 2
        x += sum(k * (p[0] + q[0]) for k, p, q in edges) * sign / 6
        z += sum(k * (p[1] + q[1]) for k, p, q in edges) * sign / 6
    x, z = x / area, z / area
    return Vector((x, -z, max(b["y"] + b["h"] for b in blocks) + 5))


def hero(tall):
    mats, trees = reset()
    campus_scene(mats, trees)
    light(MORNING, sun=4.1, sky=0.76)
    cam = camera(24 if tall else 28)
    output(*((810, 1440) if tall else (1920, 1080)), samples=8)
    s = bpy.context.scene
    n = round(SHOT * FPS)
    s.render.fps, s.frame_start, s.frame_end = FPS, 0, n * len(SHOTS) - 1

    def pose(f):
        shot = SHOTS[min(f // n, len(SHOTS) - 1)]
        t = (f % n) / (n - 1)
        mix = lambda k: tuple(a + (b - a) * t for a, b in zip(*shot[k]))
        horizon_aim(cam, mix("eye"), mix("aim"), 0.6 if tall else 0.52)
        return shot

    return pose


def write_pins(out):
    """Posisi pin tiap 6 frame dalam pecahan lebar/tinggi video, untuk label HTML di atas video."""
    from bpy_extras.object_utils import world_to_camera_view

    s, n = bpy.context.scene, round(SHOT * FPS)
    data = {}
    for tall in (False, True):
        pose, shots = hero(tall), []
        for k, shot in enumerate(SHOTS):
            pins = {i: [] for i in shot["pins"]}
            for f in range(0, n, 6):
                pose(k * n + f)
                bpy.context.view_layer.update()
                for i in pins:
                    v = world_to_camera_view(s, s.camera, pin_point(i))
                    pins[i].append([round(v.x, 3), round(1 - v.y, 3)])
            shots.append(pins)
        data["tegak" if tall else "lebar"] = shots
    whole()
    bpy.context.view_layer.update()
    at = lambda i: world_to_camera_view(s, s.camera, pin_point(i))
    data["kampus"] = {i: [round(at(i).x, 4), round(1 - at(i).y, 4)] for i in ("fakultas-teknik", "feb", "fakultas-hukum", "fisip")}
    json.dump(dict(fps=FPS, frames=n, every=6, **data), open(out, "w"))


# Azimut kamera (derajat, 0 = dari timur, 90 = dari utara), jarak dan tinggi dalam kelipatan radius, geser titik bidik.
PLACES = {
    "ukm": (205, 1.75, 0.8), "sport-center": (232, 1.25, 0.6), "mushala": (120, 2.7, 1.1), "lapangan-voli": (190, 1.25, 0.65),
    "aula": (215, 2.6, 1.0), "lapangan-reuleut": (235, 1.5, 0.75), "pusat-bahasa": (35, 2.7, 1.1), "gku-c": (290, 2.2, 0.8),
}


def places(size=1080, only=None):
    from bpy_extras.object_utils import world_to_camera_view

    mats, trees = reset()
    campus_scene(mats, trees, crowd=True)
    sun = light(MORNING, sun=3.4, sky=0.62)
    cam = camera(38)
    output(size, size, samples=32)
    plants = [o for o in bpy.data.collections["kampus"].objects if o.name.startswith("p")]
    for id, (az, dist, up) in PLACES.items():
        if only and id not in only:
            continue
        l = next(l for l in S["locations"] if l["id"] == id)
        pts = [p for b in l["blocks"] for p in b["pts"]]
        x0, x1, z0, z1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
        cx, cz, r = (x0 + x1) / 2, (z0 + z1) / 2, math.hypot(x1 - x0, z1 - z0) / 2 + 6
        y, a = l["blocks"][0]["y"], math.radians(az)
        look(cam, (cx + math.cos(a) * r * dist, -cz + math.sin(a) * r * dist, y + r * up), (cx, -cz, y + r * 0.12))
        # Matahari datang dari samping belakang kamera supaya fasad yang terlihat selalu terang.
        s = a + math.radians(52)
        sun.rotation_euler = Vector((math.cos(s) * 0.8, math.sin(s) * 0.8, 0.6)).to_track_quat("Z", "Y").to_euler()
        bpy.context.view_layer.update()
        seen = lambda p: world_to_camera_view(bpy.context.scene, cam, Vector(p))
        box = [seen((p[0], -p[1], y + up_)) for p in pts for up_ in (0, l["blocks"][0]["h"] + 2)]
        u0, u1, v0, v1 = min(p.x for p in box), max(p.x for p in box), min(p.y for p in box), max(p.y for p in box)
        near = seen((cx, -cz, y)).z
        for o in plants:  # sembunyikan pohon yang menutupi gedung atau menempel ke lensa
            q = seen(o.location + Vector((0, 0, 4.7 * o.scale.z)))
            m = 2.6 * o.scale.x / max(q.z, 1) * 0.7
            o.hide_render = 0 < q.z < near and (q.z < near * 0.45 or (u0 - m < q.x < u1 + m and v0 - m < q.y < v1 + m))
        yield id


def disc(M, coll, mats, cx, cz, R):
    """Potongan tanah bundar berkontur di atas alas kayu berlapis."""
    rings, seg = max(12, int(R / 1.6)), 144
    v = [(cx, -cz, height(cx, cz))]
    for i in range(1, rings + 1):
        for k in range(seg):
            a = 2 * math.pi * k / seg
            x, z = cx + math.cos(a) * R * i / rings, cz + math.sin(a) * R * i / rings
            v.append((x, -z, height(x, z)))
    f = [(0, 1 + (k + 1) % seg, 1 + k) for k in range(seg)]
    for i in range(rings - 1):
        for k in range(seg):
            a, b = 1 + i * seg + k, 1 + i * seg + (k + 1) % seg
            f.append((a, b, b + seg, a + seg))
    ground_object("tanah", v, f, coll, mats)
    rim = [(p[0], -p[1], p[2]) for p in v[-seg:]]
    low = min(p[2] for p in rim) - R * 0.05
    for a, b in zip(rim, rim[1:] + rim[:1]):
        M.face([(b[0], -b[1], low), (b[0], -b[1], b[2]), (a[0], -a[1], a[2]), (a[0], -a[1], low)][::-1], "lapis")
    circle = lambda r: [(cx + math.cos(2 * math.pi * k / seg) * r, cz + math.sin(2 * math.pi * k / seg) * r) for k in range(seg)]
    M.prism(circle(R * 1.035), low - R * 0.05, low, "kayu")
    return low - R * 0.05


MODELS = {"perpustakaan": 16, "fakultas-hukum": 12, "fakultas-teknik": 12, "rektorat": 14}  # m tanah di sekeliling gedung
FRAMES = 48


def model(id, w=960, h=720, samples=24, engine="BLENDER_EEVEE"):
    """Maket satu gedung; kamera dan matahari mengitari meja supaya cahaya tetap terhadap penonton."""
    mats, trees = reset()
    bpy.data.node_groups["Kabut"].nodes["jumlah"].inputs[1].default_value = 0
    c, M = collection("maket"), Mesh()
    l = next(l for l in S["locations"] if l["id"] == id)
    pts = [p for b in l["blocks"] for p in b["pts"]]
    cx, cz = (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2, (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
    R = max(math.hypot(x - cx, z - cz) for x, z in pts) + MODELS[id]
    base = disc(M, c, mats, cx, cz, R)
    buildings(M, lambda x, z: math.hypot(x - cx, z - cz) < R - 1.5)
    v = l["view"]
    d = math.hypot(v["x"] - cx, v["z"] - cz)
    k = min(1, (R - 7) / d)
    people(M, 5, cx + (v["x"] - cx) * k, cz + (v["z"] - cz) * k, 5, 5)
    M.build("gedung", c, mats)
    plant([t for t in S["trees"] if math.hypot(t["x"] - cx, t["z"] - cz) < R - 3.2], trees, c)
    rig = bpy.data.objects.new("putar", None)
    bpy.context.scene.collection.objects.link(rig)
    mid = height(cx, cz)
    rig.location = (cx, -cz, mid)
    light((0.62, -0.42, 0.62), sun=3.3, sky=0.75, soft=4, parent=rig)
    cam = camera(70)
    cam.parent = rig
    output(w, h, engine, samples, alpha=True)
    # Kamera di selatan rig (yaw 0), miring 27 derajat, jarak mengikuti radius supaya semua maket sama besar.
    t, dist = math.radians(27), R * 4.8
    look(cam, (0, -math.cos(t) * dist, math.sin(t) * dist), (0, 0, -R * 0.06))
    start = math.degrees(math.atan2(v["x"] - cx, v["z"] - cz))  # mulai dari sisi titik pandang

    def pose(f):
        rig.rotation_euler.z = math.radians(start + f * 360 / FRAMES)

    pose(0)
    return pose


def whole(w=1400, h=900, samples=48):
    """Maket seluruh kampus untuk bagian sejarah."""
    mats, trees = reset()
    bpy.data.node_groups["Kabut"].nodes["jumlah"].inputs[1].default_value = 0
    c, M = collection("maket"), Mesh()
    mats["lapis"].node_tree.nodes["lembar"].inputs["Scale"].default_value = 0.09
    cx, cz, R = -20, 95, 400
    disc(M, c, mats, cx, cz, R)
    near = lambda x, z, m: math.hypot(x - cx, z - cz) < R - m
    buildings(M, lambda x, z: near(x, z, 4))
    props(M)
    M.build("gedung", c, mats)
    plant([t for t in S["trees"] if near(t["x"], t["z"], 6)], trees, c)
    light((0.62, -0.3, 0.5), sun=3.4, sky=0.7, soft=2)
    cam = camera(70)
    output(w, h, samples=samples, alpha=True)
    t, a, dist = math.radians(33), math.radians(-118), R * 4.5
    look(cam, (cx + math.cos(a) * math.cos(t) * dist, -cz + math.sin(a) * math.cos(t) * dist, math.sin(t) * dist), (cx, -cz, -R * 0.2))


def closeup(id, az=None, up=0.45, w=960, h=640):
    """Satu gedung dari dekat tanpa pohon: untuk membandingkan tekstur dengan foto."""
    mats, _ = reset()
    c, M = collection("uji"), Mesh()
    l = next(l for l in S["locations"] if l["id"] == id)
    kampus.lokasi(M, l)
    pts = [p for b in l["blocks"] if b["h"] > 0 for p in b["pts"]]
    x0, x1, z0, z1 = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts)
    cx, cz, r = (x0 + x1) / 2, (z0 + z1) / 2, math.hypot(x1 - x0, z1 - z0) / 2 + 4
    disc(M, c, mats, cx, cz, r * 1.5)
    M.build("gedung", c, mats)
    a = math.radians(float(az)) if az else math.atan2(-(l["view"]["z"] - cz), l["view"]["x"] - cx)
    s = a + math.radians(48)
    light((math.cos(s) * 0.8, math.sin(s) * 0.8, 0.65), sun=3.4, sky=0.7)
    cam, y = camera(40), next(b["y"] for b in l["blocks"] if b["h"] > 0)
    output(w, h, samples=16)
    look(cam, (cx + math.cos(a) * r * 2.1, -cz + math.sin(a) * r * 2.1, y + r * 2.1 * float(up)), (cx, -cz, y + 4))


def export(path):
    """Gedung bertekstur untuk web: satu node per lokasi (`loc:<id>`) dan satu node `lain`, koordinat sama dengan data."""
    reset()
    mats = {f"t-{name}": texture(name, haze=False) for name in ROUGH}
    c = collection("glb")
    for l in S["locations"]:
        if any(b["h"] > 0 for b in l["blocks"]):
            M = Mesh()
            kampus.lokasi(M, l)
            M.build(f"loc:{l['id']}", c, mats)
    M = Mesh()
    for b in S["scenery"]:
        kampus.lain(M, b)
    M.build("lain", c, mats)
    # Bawaan Blender membulatkan posisi ke 12 bit: gedung 400 m dari titik nol bergeser sampai 14 cm dan lisnya berkedip.
    from io_scene_gltf2.io.exp import meshopt
    meshopt.EXP_FILTER_BITS = 20
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_image_format="WEBP", export_image_quality=90, export_meshopt_compression_enable=True,
                              export_vertex_color="MATERIAL", export_yup=True, export_animations=False, export_apply=False)


def check():
    """Cari bidang yang bertumpuk di seluruh kampus, juga antargedung; mengembalikan jumlahnya sebagai kode keluar."""
    M = Mesh()
    buildings(M)
    found = sorted(gedung.overlaps(M), key=lambda f: -f[0])
    for f in found:
        near = min(((math.hypot(f[4][0] - x, -f[4][1] - z), l["id"]) for l in S["locations"] for b in l["blocks"] for x, z in b["pts"]), default=(0, ""))
        print("TUMPUK", near[1], *f)
    print("TUMPUK total", len(found), "dari", len(M.f), "muka")
    bad = holes()
    return min(len(found) + bad, 99)


def holes():
    """Cari lubang: semua bidang satu sisi, jadi sinar yang mengenai sisi belakang lebih dulu berarti bidangnya tidak tergambar."""
    from mathutils.bvhtree import BVHTree
    jobs, bad, rays = [], 0, 0
    for l in S["locations"]:
        if any(b["h"] > 0 for b in l["blocks"]):
            jobs.append((l["id"], lambda M, l=l: kampus.lokasi(M, l)))
    for i, b in enumerate(S["scenery"]):
        jobs.append((f"lain-{i}", lambda M, b=b: kampus.lain(M, b)))
    for name, draw in jobs:
        M = Mesh()
        draw(M)
        tree = BVHTree.FromPolygons(M.v, M.f)
        ground = max(b["y"] for b in (next(l["blocks"] for l in S["locations"] if l["id"] == name) if not name.startswith("lain-") else [S["scenery"][int(name[5:])]]))
        top = [v for v in M.v if v[2] > ground]
        lo, hi = ([f(v[k] for v in top) for k in range(3)] for f in (min, max))
        c, r = Vector([(a + b) / 2 for a, b in zip(lo, hi)]), math.hypot(hi[0] - lo[0], hi[1] - lo[1]) / 2 + 1
        rnd, hit = random.Random(1), {}
        for k in range(16):
            a = k * math.pi / 8
            for up in (1.6, r * 1.6):  # tinggi mata, lalu dari udara
                eye = Vector((c.x + math.cos(a) * r * 2.2, c.y + math.sin(a) * r * 2.2, ground + up))
                for _ in range(600):
                    aim = Vector([rnd.uniform(p, q) for p, q in zip((lo[0], lo[1], ground + 0.1), hi)])
                    d = (aim - eye).normalized()
                    back = lambda h: h[2] is not None and d.dot(h[1]) > 0.02
                    where, _, face, _ = first = tree.ray_cast(eye, d)
                    rays += 1
                    # Diulang bergeser 1 cm: sinar yang tepat jatuh di garis sambungan dua bidang bukan lubang.
                    if back(first) and all(back(tree.ray_cast(eye + Vector((e, e, e)), d)) for e in (-0.01, 0.01)):
                        hit.setdefault(face, []).append((k, up > 1.6, where))
        for face, h in sorted(hit.items(), key=lambda x: -len(x[1]))[:4]:
            print("LUBANG", name, "muka", face, "sinar", len(h), "azimut", sorted({q[0] for q in h}), "di", [round(x, 1) for x in h[0][2]], "tinggi", round(h[0][2].z - ground, 1))
        bad += len(hit)
    print("LUBANG total", bad, "muka dari", rays, "sinar")
    return bad


def render(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def main(task, out, first=0, last=None):
    os.makedirs(out, exist_ok=True)
    if task in ("hero", "hero-tegak"):
        pose = hero(task == "hero-tegak")
        # Sebagai satu animasi, bukan render per frame: EEVEE memakai ulang data adegan di antara frame.
        s = bpy.context.scene
        s.frame_start, s.frame_end = int(first), int(last if last is not None else s.frame_end)
        for f in range(s.frame_start, s.frame_end + 1):
            pose(f)
            for path in ("location", "rotation_euler"):
                s.camera.keyframe_insert(path, frame=f)
        s.render.filepath = f"{out}/####"
        bpy.ops.render.render(animation=True)
    elif task == "pin":
        write_pins(f"{out}/pin.json")
    elif task == "tempat":
        for id in places():
            render(f"{out}/{id}.png")
    elif task == "lapangan":  # kartu tempat di /peta: dari tinggi mata garis lapangan tidak terbaca, jadi dilihat dari atas
        for id in places(only=("lapangan-reuleut",) if VARIAN else ("sport-center", "lapangan-voli")):
            r = bpy.context.scene.render
            r.resolution_x, r.resolution_y = 1536, 639
            bpy.context.scene.camera.data.lens = 46 if id == "sport-center" else 32
            render(f"{out}/{id}.png")
    elif task == "kampus":
        whole()
        render(f"{out}/kampus.png")
    elif task == "glb":
        export(f"{out}/{first or 'kampus'}.glb")
    elif task == "cek":
        raise SystemExit(check())
    elif task.startswith("uji:"):
        for one in task[4:].split(","):
            closeup(*one.split(":"))
            render(f"{out}/{one.replace(':', '_')}.png")
    elif task.startswith("maket:"):
        pose = model(task[6:])
        for f in range(int(first), int(last if last is not None else FRAMES - 1) + 1):
            pose(f)
            render(f"{out}/{f:02d}.png")
    else:
        raise SystemExit(f"Tugas tidak dikenal: {task}")


if __name__ == "__main__" and "--" in sys.argv:
    main(*sys.argv[sys.argv.index("--") + 1 :])
