import { centroid, sites, type CampusId, type Pt, type Site } from "../data/campus.ts";
import { distance } from "./collide.ts";

// Pohon disebar otomatis: titik grid yang digeser acak, dikelompokkan dengan value noise supaya ada
// rumpun dan tanah lapang, lalu dibuang jika menabrak gedung, jalan, lapangan, atau menghalangi titik pandang.
// Acak tapi deterministik (seed tetap): setiap kunjungan melihat kampus yang sama.

export type Tree = { x: number; z: number; s: number; tint: number }; // s = skala ukuran, tint 0..1 = variasi warna

const SPACING = 11; // m antartitik grid
const MARGIN = 120; // m hutan di luar area tur, supaya cakrawala tidak kosong
const CLUSTER = 45; // m ukuran sel noise; makin besar makin lebar rumpunnya
const KEEP = 0.4; // ambang noise: di bawah ini tanah lapang

function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hash = (i: number, j: number) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function noise(x: number, z: number) {
  const gx = x / CLUSTER;
  const gz = z / CLUSTER;
  const [i, j] = [Math.floor(gx), Math.floor(gz)];
  const [fx, fz] = [gx - i, gz - j];
  const [sx, sz] = [fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)];
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * sx;
  const bottom = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * sx;
  return top + (bottom - top) * sz;
}

function segmentDistance(x: number, z: number, [ax, az]: Pt, [bx, bz]: Pt) {
  const [ex, ez] = [bx - ax, bz - az];
  const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
  return Math.hypot(x - ax - t * ex, z - az - t * ez);
}

/** Poligon + jarak bebas pohon di sekelilingnya, dengan kotak pembatas untuk menolak cepat. */
type Keepout = { pts: Pt[]; gap: number; box: [number, number, number, number] };
const keepout = (pts: Pt[], gap: number): Keepout => ({
  pts,
  gap,
  box: [
    Math.min(...pts.map((p) => p[0])) - gap,
    Math.min(...pts.map((p) => p[1])) - gap,
    Math.max(...pts.map((p) => p[0])) + gap,
    Math.max(...pts.map((p) => p[1])) + gap,
  ],
});

function plant({ bounds, locations, roads, scenery, sceneryAreas }: Site) {
  const blocks = locations.flatMap((l) => l.blocks ?? []);
  const polygons: Keepout[] = [
    ...blocks.map((b) => keepout(b.pts, b.h > 0 ? 6 : 2)), // halaman depan gedung lokasi dibiarkan lapang
    ...scenery.map((b) => keepout(b.pts, 3)),
    ...sceneryAreas.filter((a) => a.kind !== "grass").map((a) => keepout(a.pts, 2)),
    // Muka gedung terlihat utuh dari titik pandang: tidak ada pohon di segitiga antara titik pandang dan dua ujung gedung.
    ...locations.flatMap((l) => {
      if (!l.blocks) return [];
      const { x, z } = l.view;
      const pts = l.blocks.flatMap((b) => b.pts);
      const [cx, cz] = centroid(pts);
      const side = ([px, pz]: Pt) => ((cx - x) * (pz - z) - (cz - z) * (px - x)) / Math.hypot(px - x, pz - z);
      const sorted = pts.toSorted((a, b) => side(a) - side(b));
      return [keepout([[x, z], sorted[0], sorted.at(-1)!], 3)];
    }),
  ];
  const lines: { a: Pt; b: Pt; gap: number }[] = [
    ...roads.flatMap((r) => r.pts.slice(1).map((b, i) => ({ a: r.pts[i], b, gap: r.width / 2 + 1.5 }))),
    // Garis pandang dari titik pandang ke tengah gedung tidak boleh tertutup pohon.
    ...locations.map((l) => {
      const pts = l.blocks?.flatMap((b) => b.pts);
      return { a: [l.view.x, l.view.z] as Pt, b: pts ? centroid(pts) : ([l.view.x, l.view.z] as Pt), gap: 6 };
    }),
  ];

  function free(x: number, z: number) {
    for (const k of polygons) {
      const [x0, z0, x1, z1] = k.box;
      if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && distance(x, z, k.pts) < k.gap) return false;
    }
    return lines.every((l) => segmentDistance(x, z, l.a, l.b) >= l.gap);
  }

  const random = mulberry32(2009); // tahun kampus diserahkan ke Unimal
  const b = bounds;
  const out: Tree[] = [];
  for (let z = b.minZ - MARGIN; z <= b.maxZ + MARGIN; z += SPACING) {
    for (let x = b.minX - MARGIN; x <= b.maxX + MARGIN; x += SPACING) {
      // Selalu ambil keempat angka acak supaya urutan tetap sama walau aturan buang berubah.
      const [jx, jz, s, tint] = [random(), random(), random(), random()];
      const px = x + (jx - 0.5) * SPACING * 0.8;
      const pz = z + (jz - 0.5) * SPACING * 0.8;
      if (noise(px, pz) < KEEP || !free(px, pz)) continue;
      out.push({ x: Math.round(px * 10) / 10, z: Math.round(pz * 10) / 10, s: 0.75 + s * 0.6, tint });
    }
  }
  return out;
}

const planted: Partial<Record<CampusId, Tree[]>> = {};
/** Pohon satu kampus; disebar sekali saat pertama dibutuhkan. */
export const treesOf = ({ id }: { id: CampusId }) => (planted[id] ??= plant(sites[id]));
