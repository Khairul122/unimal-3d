# Memotret tiap lokasi dari titik pandangnya di /tour ke <folder>/<id>.webp (1536×639), untuk kartu tempat di /peta.
# Jalankan saat server hidup: python scripts/foto-lokasi.py public/images/lokasi http://localhost:3000 [id ...]
import io, json, os, sys
from PIL import Image
from playwright.sync_api import sync_playwright

W, H, OUT_H = 1536, 1100, 639
TOP = H // 2 - round(OUT_H * 0.62)  # cakrawala di 62% tinggi gambar: gedung lebih besar daripada rumput di depannya
out, base, ids = sys.argv[1], sys.argv[2], sys.argv[3:]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
scenes = [json.load(open(f"{root}/assets/scene{s}.json", encoding="utf8")) for s in ("", "-reuleut")]
known = [l["id"] for s in scenes for l in s["locations"] if l["id"] not in ("sport-center", "lapangan-voli", "lapangan-reuleut")]  # tiga ini dari render-maket.py -- lapangan
assert set(ids) <= set(known), f"id tidak dikenal: {set(ids) - set(known)}"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--use-angle=d3d11"])
    for id in ids or known:
        pg = b.new_page(viewport={"width": W, "height": H})
        with pg.expect_response(lambda r: "/models/" in r.url and r.ok, timeout=60000):
            pg.goto(f"{base}/tour/?lokasi={id}", wait_until="load")
        pg.add_style_tag(content="*{visibility:hidden!important}canvas{visibility:visible!important;position:fixed!important;inset:0!important;z-index:9999}")
        # Kanvas mengikuti ukuran induknya; beri induk setinggi layar supaya cakrawala tepat di tengah.
        pg.evaluate("() => { const p = document.querySelector('canvas').parentElement.parentElement; p.style.cssText += ';position:fixed;inset:0;width:100vw;height:100vh' }")
        pg.wait_for_timeout(6000)
        size = pg.evaluate("() => { const r = document.querySelector('canvas').getBoundingClientRect(); return [r.width, r.height] }")
        assert size == [W, H], f"{id}: kanvas {size}"
        im = Image.open(io.BytesIO(pg.screenshot())).convert("RGB").crop((0, TOP, W, TOP + OUT_H))
        assert im.resize((64, 27)).getcolors(200) is None, f"{id}: gambar kosong"
        im.save(f"{out}/{id}.webp", quality=80, method=6)
        print(id, os.path.getsize(f"{out}/{id}.webp") // 1024, "KB", flush=True)
        pg.close()
    b.close()
