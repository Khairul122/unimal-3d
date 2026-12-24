import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { Block, Pt, Style } from "@/data/campus";
import { SINK } from "@/lib/terrain";

// Geometri gedung dari poligon denah: dinding diekstrusi, pita jendela per lantai, dan atap
// pelana/perisai/datar yang mengikuti sumbu panjang gedung.

const FLOOR = 3.6; // m per lantai
const OVERHANG = 0.6; // m, teritis atap
const MAX_RISE = 3; // m, tinggi atap miring paling tinggi

type Look = { wall: string; band: string; roof: string; shape: "gable" | "hip" | "flat" };

export const looks: Record<Exclude<Style, "lapangan" | "plaza">, Look> = {
  teknik: { wall: "#ecd9a0", band: "#f6f3ea", roof: "#9ba3a7", shape: "gable" },
  baru: { wall: "#eceeec", band: "#5b8db0", roof: "#b9bfc2", shape: "gable" },
  modern: { wall: "#e8e9e6", band: "#5f8fa8", roof: "#9aa0a4", shape: "flat" },
  merah: { wall: "#efe9dc", band: "#6d8a94", roof: "#a4442f", shape: "gable" },
  gelap: { wall: "#e4e4e0", band: "#6d8a94", roof: "#50565c", shape: "gable" },
  exxon: { wall: "#f4f1ea", band: "#7f9298", roof: "#ad4a33", shape: "hip" },
  lama: { wall: "#f1efe6", band: "#4c5750", roof: "#6d4c3b", shape: "gable" },
  kaca: { wall: "#dce4df", band: "#c3cfca", roof: "#d4dbd8", shape: "gable" },
  kanopi: { wall: "#d9d6cf", band: "#d9d6cf", roof: "#9a3f3a", shape: "flat" },
};

export const surface: Record<string, string> = {
  lapangan: "#5f9e45",
  plaza: "#cfc9bd",
  pitch: "#5f9e45",
  grass: "#86b65a",
  pool: "#5aa9c9",
  parking: "#a9a59c",
};

/** Persegi panjang terkecil yang memuat poligon: pusat, sumbu panjang (u), sumbu pendek (v), dan ukurannya. */
function frame(pts: Pt[]) {
  let best = { area: Infinity, cx: 0, cz: 0, ux: 1, uz: 0, L: 0, W: 0 };
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[(i + pts.length - 1) % pts.length];
    const len = Math.hypot(pts[i][0] - ax, pts[i][1] - az);
    if (len < 1e-6) continue;
    const ux = (pts[i][0] - ax) / len;
    const uz = (pts[i][1] - az) / len;
    const us = pts.map(([x, z]) => x * ux + z * uz);
    const vs = pts.map(([x, z]) => -x * uz + z * ux);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const area = (u1 - u0) * (v1 - v0);
    if (area >= best.area) continue;
    const [mu, mv] = [(u0 + u1) / 2, (v0 + v1) / 2];
    best = { area, cx: mu * ux - mv * uz, cz: mu * uz + mv * ux, ux, uz, L: u1 - u0, W: v1 - v0 };
  }
  // Sumbu u selalu sisi terpanjang (arah bubungan).
  if (best.W > best.L) best = { ...best, ux: -best.uz, uz: best.ux, L: best.W, W: best.L };
  return best;
}

/** Skala poligon di kerangka gedungnya: sumbu panjang dikali su, sumbu pendek dikali sv. */
function scaleIn(pts: Pt[], f: ReturnType<typeof frame>, su: number, sv: number): Pt[] {
  return pts.map(([x, z]) => {
    const u = (x - f.cx) * f.ux + (z - f.cz) * f.uz;
    const v = -(x - f.cx) * f.uz + (z - f.cz) * f.ux;
    return [f.cx + u * su * f.ux - v * sv * f.uz, f.cz + u * su * f.uz + v * sv * f.ux];
  });
}

/** Perbesar (o > 0) atau perkecil poligon sejauh kira-kira o meter di tiap sisi. */
function grow(pts: Pt[], o: number): Pt[] {
  const f = frame(pts);
  return scaleIn(pts, f, (f.L + 2 * o) / f.L, (f.W + 2 * o) / f.W);
}

// Shape di bidang XY dengan y = -z; setelah rotateX(-90°) kembali ke XZ dan ekstrusi mengarah ke atas.
function shape(pts: Pt[], hole?: Pt[]) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  if (hole) s.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  return s;
}

function prism(pts: Pt[], y: number, height: number) {
  const g = new THREE.ExtrudeGeometry(shape(pts), { depth: height, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  g.deleteAttribute("uv");
  return g;
}

/** Atap miring: alas = denah + teritis, puncak = alas yang dipipihkan ke garis bubungan. */
function slopedRoof(pts: Pt[], y: number, hip: boolean) {
  const f = frame(pts);
  const base = grow(pts, OVERHANG);
  const top = scaleIn(base, frame(base), hip ? Math.max(0, (f.L - f.W) / (f.L + 2 * OVERHANG)) : 1, 0);
  const rise = Math.min(MAX_RISE, f.W * 0.2);
  const pos: number[] = [];
  for (let i = 0; i < base.length; i++) {
    const j = (i + 1) % base.length;
    const [a, b, c, d] = [base[i], base[j], top[j], top[i]];
    pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y + rise, c[1]);
    pos.push(a[0], y, a[1], c[0], y + rise, c[1], d[0], y + rise, d[1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

export type Parts = { walls: THREE.BufferGeometry; bands: THREE.BufferGeometry; roof: THREE.BufferGeometry };

/** Bagian gedung yang lantainya setinggi `y`; dinding diteruskan SINK m ke bawah supaya tidak melayang di tanah miring. */
export function buildingParts(b: Block, y = 0): Parts {
  const look = looks[b.style as keyof typeof looks];
  const floors = Math.max(1, Math.round(b.h / FLOOR));
  const bandPts = grow(b.pts, 0.06);
  const bands = mergeGeometries(
    Array.from({ length: floors }, (_, i) => prism(bandPts, i * (b.h / floors) + 1.1, Math.min(1.3, b.h / floors - 1.4))),
  );
  const roof =
    look.shape === "flat"
      ? prism(grow(b.pts, 0.3), b.h, 0.6)
      : slopedRoof(b.pts, b.h, look.shape === "hip");
  const parts = { walls: prism(b.pts, -SINK, b.h + SINK), bands, roof };
  for (const g of Object.values(parts)) g.translate(0, y, 0);
  return parts;
}

/** Gabungkan banyak gedung menjadi satu geometri per bagian: satu draw call per bagian. */
export function mergeParts(list: Parts[]): Parts {
  return {
    walls: mergeGeometries(list.map((p) => p.walls)),
    bands: mergeGeometries(list.map((p) => p.bands)),
    roof: mergeGeometries(list.map((p) => p.roof)),
  };
}

/** Permukaan datar (lapangan, plaza, rumput) dari poligon, menghadap ke atas. */
export function flat(pts: Pt[], y: number, hole?: Pt[]) {
  const g = new THREE.ShapeGeometry(shape(pts, hole));
  g.rotateX(-Math.PI / 2);
  g.translate(0, y, 0);
  return g;
}

/**
 * Pita jalan selebar `width` mengikuti polyline, dengan sambungan bundar di tiap titik belok. Ruas dicacah
 * per `step` m dan tiap titik diangkat `lift` m di atas `ground`, jadi jalan mengikuti kontur tanah.
 * UV dalam meter: u sepanjang jalan, v melintang. Tanpa `round`, sambungan bundar tidak dibuat (garis marka).
 */
export function roadGeometry(roads: { width: number; pts: Pt[] }[], ground: (x: number, z: number) => number, lift: number, step: number, round = true) {
  const pos: number[] = [];
  const uv: number[] = [];
  const put = ([x, z]: Pt, u: number, v: number) => {
    pos.push(x, ground(x, z) + lift, z);
    uv.push(u, v);
  };
  for (const { width, pts } of roads) {
    const w = width / 2;
    let run = 0;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 1e-6) continue;
      const nx = (-(b[1] - a[1]) / len) * w;
      const nz = ((b[0] - a[0]) / len) * w;
      const n = Math.ceil(len / step);
      for (let k = 0; k < n; k++) {
        const [t0, t1] = [k / n, (k + 1) / n];
        const p: Pt = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
        const q: Pt = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
        const [p1, p2, q1, q2]: Pt[] = [
          [p[0] + nx, p[1] + nz],
          [p[0] - nx, p[1] - nz],
          [q[0] + nx, q[1] + nz],
          [q[0] - nx, q[1] - nz],
        ];
        const [u0, u1] = [run + len * t0, run + len * t1];
        put(p1, u0, w);
        put(q1, u1, w);
        put(q2, u1, -w);
        put(p1, u0, w);
        put(q2, u1, -w);
        put(p2, u0, -w);
      }
      run += len;
    }
    for (const [x, z] of round ? pts : []) {
      for (let k = 0; k < 10; k++) {
        const t0 = (k / 10) * Math.PI * 2;
        const t1 = ((k + 1) / 10) * Math.PI * 2;
        put([x, z], 0, 0);
        for (const t of [t0, t1]) put([x + Math.cos(t) * w, z + Math.sin(t) * w], Math.cos(t) * w, Math.sin(t) * w);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals(); // arah segitiga campur; material DoubleSide membalik normal yang menghadap bawah
  return g;
}
