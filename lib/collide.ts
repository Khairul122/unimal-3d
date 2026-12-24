import type { Pt } from "../data/osm.ts";

/** Titik di dalam poligon (ray casting; poligon cekung juga benar). */
export function inside(x: number, z: number, poly: Pt[]) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

/** Titik terdekat di tepi poligon, beserta arah tepi tempat titik itu berada. */
function nearestEdge(x: number, z: number, poly: Pt[]) {
  let best = { d2: Infinity, qx: 0, qz: 0, ex: 1, ez: 0 };
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j];
    const ex = poly[i][0] - ax;
    const ez = poly[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    const qx = ax + t * ex;
    const qz = az + t * ez;
    const d2 = (x - qx) ** 2 + (z - qz) ** 2;
    if (d2 < best.d2) best = { d2, qx, qz, ex, ez };
  }
  return best;
}

/** Jarak ke badan poligon; 0 jika titik ada di dalamnya. */
export function distance(x: number, z: number, poly: Pt[]) {
  return inside(x, z, poly) ? 0 : Math.sqrt(nearestEdge(x, z, poly).d2);
}

/** Dorong lingkaran berjari-jari r keluar dari setiap poligon yang ditabraknya. */
export function collide(x: number, z: number, r: number, polys: Pt[][]): [number, number] {
  for (const poly of polys) {
    const { d2, qx, qz, ex, ez } = nearestEdge(x, z, poly);
    const isInside = inside(x, z, poly);
    if (!isInside && d2 >= r * r) continue;
    const d = Math.sqrt(d2);
    let nx: number;
    let nz: number;
    if (d > 1e-9) {
      // Arah keluar: dari tepi ke pemain jika di luar, sebaliknya jika sudah masuk.
      nx = ((x - qx) / d) * (isInside ? -1 : 1);
      nz = ((z - qz) / d) * (isInside ? -1 : 1);
    } else {
      // Tepat di garis tepi: pakai normal tepi yang mengarah ke luar.
      const len = Math.hypot(ex, ez);
      nx = ez / len;
      nz = -ex / len;
      if (inside(qx + nx * 1e-3, qz + nz * 1e-3, poly)) [nx, nz] = [-nx, -nz];
    }
    x = qx + nx * r;
    z = qz + nz * r;
  }
  return [x, z];
}

/** Pindah dari `from` ke (x, z) sambil menabrak. Langkah panjang (fps rendah) dipecah supaya pagar tipis tidak terlompati. */
export function move(from: { x: number; z: number }, x: number, z: number, r: number, polys: Pt[][]): [number, number] {
  const n = Math.ceil(Math.hypot(x - from.x, z - from.z) / r) || 1;
  let p: [number, number] = [from.x, from.z];
  for (let i = 0; i < n; i++) p = collide(p[0] + (x - from.x) / n, p[1] + (z - from.z) / n, r, polys);
  return p;
}
