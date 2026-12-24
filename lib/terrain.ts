import { centroid, siteAt, sites, type CampusId, type Pt, type Site } from "../data/campus.ts";
import { elevation } from "../data/elevation.ts";
import { elevation as elevationReuleut } from "../data/elevation-reuleut.ts";
import { distance, inside } from "./collide.ts";

// Kontur tanah dari SRTM 30 m, dihaluskan karena SRTM ikut mengukur tajuk pohon. Gedung, lapangan, dan
// halaman berdiri di "teras" datar; tanah di sekelilingnya melandai ke kontur asli (makin dalam galian, makin panjang lerengnya).
// Tinggi relatif terhadap rata-rata area, dan memudar ke 0 di tepi grid supaya menyambung dengan tanah datar di luar.
// Tiap kampus punya kontur sendiri, dihitung sekali saat pertama dibutuhkan.

const SIGMA = 1.5; // sel SRTM (×30 m) untuk penghalusan Gauss
const RAMP = 8; // m lereng terpendek dari tepi teras ke kontur asli
const GRADE = 4; // lereng teras paling curam ±1:GRADE; teras yang jauh lebih rendah/tinggi dari bukit sekitarnya mendapat lereng lebih panjang
const EDGE = 90; // m pemudaran di tepi grid
export const CELL = 4; // m per sel mesh tanah
export const SINK = 3; // m dinding gedung ditanam di bawah lantainya, menutup celah di tanah miring

type Elevation = typeof elevation;

function smoothed(E: Elevation) {
  const r = Math.ceil(SIGMA * 3);
  const kernel = Array.from({ length: 2 * r + 1 }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * SIGMA ** 2)));
  const pass = (src: number[], along: (c: number, r: number) => number, n: number, len: number) => {
    const out = new Array<number>(src.length);
    for (let line = 0; line < n; line++)
      for (let i = 0; i < len; i++) {
        let sum = 0;
        let w = 0;
        kernel.forEach((k, j) => {
          const t = Math.max(0, Math.min(len - 1, i + j - r));
          sum += src[along(line, t)] * k;
          w += k;
        });
        out[along(line, i)] = sum / w;
      }
    return out;
  };
  const rows = pass(E.h, (row, c) => row * E.cols + c, E.rows, E.cols);
  const both = pass(rows, (col, row) => row * E.cols + col, E.cols, E.rows);
  const mean = both.reduce((a, b) => a + b, 0) / both.length;
  return both.map((h) => h - mean);
}
const smoothstep = (t: number) => t * t * (3 - 2 * t);
type Pad = { pts: Pt[]; y: number; ramp: number; box: [number, number, number, number] };

const WALK = 4; // m, setengah lebar pelataran dari titik pandang ke gedung

function build({ locations, scenery, sceneryAreas }: Site, E: Elevation) {
  const dem = smoothed(E);
  const [gx1, gz1] = [E.x0 + (E.cols - 1) * E.step, E.z0 + (E.rows - 1) * E.step];

  /** Kontur asli (dihaluskan) di titik mana pun, bilinear dari grid SRTM. */
  function contour(x: number, z: number) {
    const fx = Math.max(0, Math.min(E.cols - 1.001, (x - E.x0) / E.step));
    const fz = Math.max(0, Math.min(E.rows - 1.001, (z - E.z0) / E.step));
    const [i, j] = [Math.floor(fx), Math.floor(fz)];
    const [u, v] = [fx - i, fz - j];
    const at = (c: number, r: number) => dem[r * E.cols + c];
    const h = (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    const edge = Math.min(x - E.x0, gx1 - x, z - E.z0, gz1 - z);
    return h * smoothstep(Math.max(0, Math.min(1, edge / EDGE)));
  }

  const pad = (pts: Pt[], y: number): Pad => {
    const cut = Math.max(...pts.map(([x, z]) => Math.abs(contour(x, z) - y))); // beda teras dengan kontur di tepinya
    const ramp = Math.max(RAMP, cut * GRADE);
    return {
      pts,
      y,
      ramp,
      box: [
        Math.min(...pts.map((p) => p[0])) - ramp,
        Math.min(...pts.map((p) => p[1])) - ramp,
        Math.max(...pts.map((p) => p[0])) + ramp,
        Math.max(...pts.map((p) => p[1])) + ramp,
      ],
    };
  };
  const level = (pts: Pt[]) => contour(...centroid(pts));

  // Satu lokasi = satu teras setinggi tanah di titik pandangnya, supaya pengunjung melihat gedung dari lantai yang
  // sama (tidak tertutup tanggul) dan kompleks gedung (mis. Fakultas Teknik) berdiri sejajar. Pelataran lurus dari
  // titik pandang ke tengah gedung ikut didatarkan.
  const pads: Pad[] = [
    ...locations.flatMap((l) => {
      const blocks = l.blocks ?? [];
      if (!blocks.length) return [];
      const y = l.y ?? contour(l.view.x, l.view.z);
      const [cx, cz] = centroid(blocks.flatMap((b) => b.pts));
      const len = Math.hypot(cx - l.view.x, cz - l.view.z) || 1;
      const [nx, nz] = [(-(cz - l.view.z) / len) * WALK, ((cx - l.view.x) / len) * WALK];
      const walk: Pt[] = [
        [l.view.x + nx, l.view.z + nz],
        [cx + nx, cz + nz],
        [cx - nx, cz - nz],
        [l.view.x - nx, l.view.z - nz],
      ];
      return [...blocks.map((b) => pad(b.pts, y)), pad(walk, y)];
    }),
    // Rumput mengikuti kontur (bisa ratusan meter); lapangan dan kolam didatarkan.
    ...sceneryAreas.filter((a) => a.kind !== "grass").map((a) => pad(a.pts, a.y ?? level(a.pts))),
  ];
  // Bangunan lain mengikuti konturnya sendiri, kecuali yang berdiri di atas halaman: setinggi halamannya.
  pads.push(...scenery.map((b) => pad(b.pts, b.y ?? pads.find((p) => inside(...centroid(b.pts), p.pts))?.y ?? level(b.pts))));
  const padOf = new Map(pads.map((p) => [p.pts, p.y]));

  /** Tinggi lantai teras untuk poligon gedung/area dari data kampus. */
  function groundY(pts: Pt[]) {
    return padOf.get(pts) ?? level(pts);
  }

  /** Tinggi tanah sebelum dicacah ke mesh: teras di dalam poligon, melandai ke kontur di luarnya. */
  function shape(x: number, z: number) {
    let wsum = 0;
    let ysum = 0;
    for (const p of pads) {
      const [x0, z0, x1, z1] = p.box;
      if (x < x0 || x > x1 || z < z0 || z > z1) continue;
      const d = distance(x, z, p.pts);
      if (d >= p.ramp) continue;
      const w = 1 - smoothstep(d / p.ramp);
      wsum += w;
      ysum += w * p.y;
    }
    return wsum >= 1 ? ysum / wsum : ysum + (1 - wsum) * contour(x, z);
  }

  /** Grid tinggi mesh tanah: (nx × nz) titik berjarak CELL, mulai dari (x0, z0). */
  const grid = (() => {
    const nx = Math.floor((gx1 - E.x0) / CELL) + 1;
    const nz = Math.floor((gz1 - E.z0) / CELL) + 1;
    const h = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) h[j * nx + i] = shape(E.x0 + i * CELL, E.z0 + j * CELL);
    return { x0: E.x0, z0: E.z0, nx, nz, h };
  })();

  /**
   * Tinggi tanah persis seperti mesh yang digambar: tiap sel dibelah diagonal dari (i+1, j) ke (i, j+1),
   * sama dengan urutan segitiga di components/tour/Exterior.tsx. Di luar grid tanah datar (0).
   */
  function heightAt(x: number, z: number) {
    const fx = (x - grid.x0) / CELL;
    const fz = (z - grid.z0) / CELL;
    if (fx < 0 || fz < 0 || fx >= grid.nx - 1 || fz >= grid.nz - 1) return 0;
    const [i, j] = [Math.floor(fx), Math.floor(fz)];
    const [u, v] = [fx - i, fz - j];
    const at = (c: number, r: number) => grid.h[r * grid.nx + c];
    return u + v <= 1
      ? at(i, j) + (at(i + 1, j) - at(i, j)) * u + (at(i, j + 1) - at(i, j)) * v
      : at(i + 1, j + 1) + (at(i, j + 1) - at(i + 1, j + 1)) * (1 - u) + (at(i + 1, j) - at(i + 1, j + 1)) * (1 - v);
  }
  return { contour, groundY, grid, heightAt };
}

const data: Record<CampusId, Elevation> = { "bukit-indah": elevation, reuleut: elevationReuleut };
const built: Partial<Record<CampusId, ReturnType<typeof build>>> = {};
/** Tanah satu kampus. */
export const terrainOf = ({ id }: { id: CampusId }) => (built[id] ??= build(sites[id], data[id]));

export const contour = (x: number, z: number) => terrainOf(siteAt(x)).contour(x, z);
export const groundY = (pts: Pt[]) => terrainOf(siteAt(pts[0][0])).groundY(pts);
export const heightAt = (x: number, z: number) => terrainOf(siteAt(x)).heightAt(x, z);
