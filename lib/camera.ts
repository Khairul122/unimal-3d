import type { Box } from "../data/campus.ts";
import type { Pt } from "../data/osm.ts";

// Kamera peta tanpa three.js: denah, pin, dan rute memakai hitungan ini, dan scene 3D meniru kameranya.
// phi = kemiringan dari tegak lurus (0 = dari atas), theta = arah putar (0 = utara di atas), d = jarak ke titik tengah.

export type View = { x: number; z: number; d: number; phi: number; theta: number };
/** Ukuran bingkai (px). `cx, cy, aw, ah` = tengah dan ukuran bagian yang tidak tertutup panel. */
export type Frame = { w: number; h: number; cx: number; cy: number; aw: number; ah: number };

export const FOV = 30; // derajat, vertikal
export const NEAR = 60; // m, jarak kamera terdekat
export const MAX_TILT = 1.27;
const { sin, cos, hypot, min, max } = Math;

/** Jarak fokus dalam piksel: benda 1 m sejauh d meter tampak selebar focal / d piksel. */
export const focal = (f: Frame) => f.h / 2 / Math.tan((FOV * Math.PI) / 360);

/** Sumbu kamera di dunia: kanan layar, atas layar, dan arah dari titik tengah ke kamera. */
export function axes({ phi, theta }: View) {
  const [sp, cp, st, ct] = [sin(phi), cos(phi), sin(theta), cos(theta)];
  return { right: [ct, 0, -st], up: [-cp * st, sp, -cp * ct], back: [sp * st, cp, sp * ct] };
}
const dot = (a: number[], x: number, y: number, z: number) => a[0] * x + a[1] * y + a[2] * z;

/** Titik dunia ke piksel layar + kedalaman (m). `level` = tinggi tanah di titik tengah kamera. */
export function project(v: View, f: Frame, x: number, y: number, z: number, level = 0) {
  const { right, up, back } = axes(v);
  const [dx, dy, dz] = [x - v.x, y - level, z - v.z];
  const depth = v.d - dot(back, dx, dy, dz);
  const k = focal(f) / max(depth, 1);
  return [f.cx + k * dot(right, dx, dy, dz), f.cy - k * dot(up, dx, dy, dz), depth] as const;
}

/** Titik tanah di bawah piksel layar, `h` meter di atas tanah titik tengah kamera; null jika yang ditunjuk langit. */
export function groundAt(v: View, f: Frame, sx: number, sy: number, h = 0): Pt | null {
  const { right, up, back } = axes(v);
  const [a, b, c] = [sx - f.cx, f.cy - sy, -focal(f)];
  const dir = [0, 1, 2].map((i) => right[i] * a + up[i] * b + back[i] * c);
  if (dir[1] > c * 0.05) return null; // hampir sejajar tanah: titiknya terlalu jauh untuk dipakai
  const s = (h - back[1] * v.d) / dir[1];
  return [v.x + back[0] * v.d + dir[0] * s, v.z + back[2] * v.d + dir[2] * s];
}

/** matrix3d yang menempelkan denah (1 px = 1 m, sudut kiri atas di minX, minZ) ke bidang tanah y = 0. */
export function sheetMatrix(v: View, f: Frame, box: Box, level = 0) {
  const { right, up, back } = axes(v);
  const F = focal(f);
  const column = (x: number, y: number, z: number, d: number) => {
    const w = d - dot(back, x, y, z);
    return [f.cx * w + F * dot(right, x, y, z), f.cy * w - F * dot(up, x, y, z), 0, w];
  };
  const m = [...column(1, 0, 0, 0), ...column(0, 0, 1, 0), 0, 0, 1, 0, ...column(box.minX - v.x, -level, box.minZ - v.z, v.d)];
  return `matrix3d(${m.map((n) => (n / m[15]).toFixed(9)).join()})`;
}

/** Geser kamera supaya titik tanah `at` berada tepat di bawah piksel (sx, sy). */
export function pin(v: View, f: Frame, at: Pt, sx: number, sy: number): View {
  const now = groundAt(v, f, sx, sy);
  return now ? { ...v, x: v.x + at[0] - now[0], z: v.z + at[1] - now[1] } : v;
}

/** Sudut dan jarak yang memuat semua titik di bagian bingkai yang terlihat. */
export function fit(v: View, f: Frame, pts: Pt[], fill = 0.82): View {
  const [st, ct, cp] = [sin(v.theta), cos(v.theta), cos(v.phi)];
  const us = pts.map(([x, z]) => x * ct - z * st);
  const vs = pts.map(([x, z]) => x * st + z * ct);
  const [u0, u1, v0, v1] = [min(...us), max(...us), min(...vs), max(...vs)];
  const [u, w] = [(u0 + u1) / 2, (v0 + v1) / 2];
  // Bagian yang dekat kamera tampak lebih besar saat miring, jadi separuh kedalamannya ditambahkan ke jarak.
  const d = focal(f) * max((u1 - u0) / f.aw, ((v1 - v0) * cp) / f.ah) / fill + ((v1 - v0) / 2) * sin(v.phi);
  return { ...v, x: u * ct + w * st, z: w * ct - u * st, d };
}

/** Batas gerak: titik tengah tetap di kampus, jarak antara NEAR dan `far`. */
export function clamp(v: View, box: Box, far: number): View {
  const within = (n: number, a: number, b: number) => max(a, min(b, n));
  return {
    x: within(v.x, box.minX, box.maxX),
    z: within(v.z, box.minZ, box.maxZ),
    d: within(v.d, NEAR, far),
    phi: within(v.phi, 0, MAX_TILT),
    theta: v.theta,
  };
}

const TURN = 2 * Math.PI;
/** Sudut setara di antara -π dan π. */
export const wrap = (a: number) => a - TURN * Math.round(a / TURN);

/** Satu langkah menuju `goal`; jarak dihaluskan secara logaritmik supaya laju perbesarannya terasa rata. */
export function step(v: View, goal: View, k: number): View {
  const turn = wrap(goal.theta - v.theta);
  const near =
    hypot(goal.x - v.x, goal.z - v.z) < v.d * 0.0005 && Math.abs(goal.d / v.d - 1) < 0.001 && Math.abs(goal.phi - v.phi) < 0.001 && Math.abs(turn) < 0.001;
  if (near || k >= 1) return { ...goal, theta: wrap(goal.theta) };
  const mix = (a: number, b: number) => a + (b - a) * k;
  return { x: mix(v.x, goal.x), z: mix(v.z, goal.z), d: v.d * (goal.d / v.d) ** k, phi: mix(v.phi, goal.phi), theta: v.theta + turn * k };
}
