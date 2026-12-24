import { test } from "node:test";
import assert from "node:assert/strict";
import { sites } from "../data/campus.ts";
import type { Pt } from "../data/osm.ts";
import { clamp, fit, focal, groundAt, pin, project, sheetMatrix, step, type Frame, type View } from "./camera.ts";
import { fromLatLng, latLngText, toLatLng } from "./geo.ts";
import { pageUrl, parsePage } from "./map-url.ts";
import { findRoute, snap } from "./route.ts";
import { score } from "./search.ts";

const { bounds, locations } = sites["bukit-indah"];
const f: Frame = { w: 1000, h: 800, cx: 560, cy: 340, aw: 880, ah: 680 };
const views: View[] = [
  { x: 0, z: 0, d: 900, phi: 0, theta: 0 },
  { x: 40, z: -90, d: 400, phi: 0.7, theta: -0.45 },
  { x: -200, z: 300, d: 250, phi: 1.2, theta: 2.4 },
];
const close = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test("kamera: utara di atas saat dilihat dari atas, dan skalanya benar", () => {
  const [x, y] = project(views[0], f, 100, 0, -100);
  close(x, f.cx + (100 * focal(f)) / 900);
  close(y, f.cy - (100 * focal(f)) / 900);
});

test("kamera: piksel → tanah → piksel kembali ke titik semula, juga saat miring dan diputar", () => {
  for (const v of views)
    for (const [sx, sy] of [[560, 340], [200, 500], [900, 640]]) {
      const [x, z] = groundAt(v, f, sx, sy)!;
      const [px, py] = project(v, f, x, 0, z);
      close(px, sx, 1e-6);
      close(py, sy, 1e-6);
      const at: Pt = [30, 20];
      const back = groundAt(pin(v, f, at, sx, sy), f, sx, sy)!;
      close(back[0], at[0]);
      close(back[1], at[1]);
    }
  assert.equal(groundAt(views[2], f, 500, -900), null); // langit
});

test("kamera: matriks denah sama dengan proyeksi titik", () => {
  for (const v of views) {
    const m = sheetMatrix(v, f, bounds, 5).slice(9, -1).split(",").map(Number);
    const [x, z] = [v.x + 30, v.z - 40];
    const [u, w] = [x - bounds.minX, z - bounds.minZ];
    const h = (i: number) => m[i] * u + m[4 + i] * w + m[12 + i];
    const [px, py] = project(v, f, x, 0, z, 5);
    close(h(0) / h(3), px, 0.01);
    close(h(1) / h(3), py, 0.01);
  }
});

test("kamera: fit memuat semua titik di bagian yang terlihat, step sampai ke tujuan", () => {
  const pts = locations.map((l): Pt => [l.view.x, l.view.z]);
  for (const v of views) {
    const g = fit(v, f, pts);
    for (const [x, z] of pts) {
      const [px, py] = project(g, f, x, 0, z);
      assert.ok(Math.abs(px - f.cx) <= f.aw / 2 && Math.abs(py - f.cy) <= f.ah / 2, `keluar bingkai: ${px.toFixed()}, ${py.toFixed()}`);
    }
  }
  let v = views[0];
  for (let i = 0; i < 200; i++) v = step(v, views[1], 0.1);
  assert.deepEqual(v, views[1]);
  assert.equal(clamp({ ...views[0], x: 9999, d: 1 }, bounds, 2000).x, bounds.maxX);
});

test("koordinat bolak-balik ke lintang dan bujur", () => {
  const [lat, lng] = toLatLng([100, -200]);
  const [x, z] = fromLatLng(lat, lng);
  close(x, 100, 1e-6);
  close(z, -200, 1e-6);
  assert.equal(latLngText([0, 0]), "5.20444,97.06400");
  assert.equal(latLngText(sites.reuleut.origin), "5.23234,96.98421"); // dicocokkan dengan Google Maps: antara masjid dan rektorat
});

test("rute: setiap pasangan lokasi tersambung, wajar, dan bolak-balik sama panjang", () => {
  for (const { locations } of Object.values(sites)) {
    const spots = locations.map((l): Pt => [l.view.x, l.view.z]);
    for (const [i, a] of spots.entries())
      for (const b of spots.slice(i)) {
        const r = findRoute(a, b)!;
        const [p, q] = [snap(a).p, snap(b).p];
        const direct = Math.hypot(p[0] - q[0], p[1] - q[1]);
        const drawn = r.pts.slice(1).reduce((s, c, i) => s + Math.hypot(c[0] - r.pts[i][0], c[1] - r.pts[i][1]), 0);
        close(drawn, r.m, 0.01);
        assert.ok(r.m >= direct - 0.01 && r.m < 2500, `${r.m}`);
        close(r.m, findRoute(b, a)!.m, 0.01);
        close(r.steps.reduce((s, c) => s + c.m, 0), r.m, 2);
      }
  }
  assert.equal(findRoute([0, 0], sites.reuleut.origin), null); // beda kampus
});

test("alamat halaman: bolak-balik, dan posisi sendiri tidak pernah ikut tertulis", () => {
  for (const url of ["", "#rektorat", "#kategori-ibadah", "?titik=5.20444,97.06400", "?dari=saya&ke=rektorat", "?dari=&ke=5.20000,97.06000", "?kampus=reuleut", "?kampus=reuleut#kategori-ibadah", "?dari=saya&ke=masjid&kampus=reuleut"])
    assert.equal(pageUrl(parsePage(`/peta/${url}`)), url);
  assert.deepEqual(parsePage("/peta/?titik=bukan-angka"), { view: "daftar", campus: "bukit-indah" });
});

test("pencarian: nama, singkatan, dan prodi ditemukan; yang tidak ada tidak dipaksakan", () => {
  const top = (q: string) =>
    locations
      .map((l) => ({ id: l.id, s: score(q, l.name, l.aliases) }))
      .filter((r) => r.s !== null)
      .sort((a, b) => a.s! - b.s!)
      .map((r) => r.id);
  assert.equal(top("rekt")[0], "rektorat");
  assert.equal(top("GKU C")[0], "gku-c");
  assert.equal(top("teknik informatika")[0], "teknik-informatika");
  assert.equal(top("musala")[0], "mushala");
  assert.deepEqual(top("kantin zzz"), []);
});
