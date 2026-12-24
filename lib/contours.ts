import type { Box } from "../data/campus.ts";
import { contour } from "./terrain.ts";

/** Garis kontur tanah tiap `gap` meter sebagai path SVG (marching squares di atas grid `cell` meter). */
export function contourPath(box: Box, gap = 5, cell = 10) {
  let out = "";
  const seg = (a: number[], b: number[]) => (out += `M${a[0].toFixed(1)} ${a[1].toFixed(1)}L${b[0].toFixed(1)} ${b[1].toFixed(1)}`);
  for (let x = box.minX; x < box.maxX; x += cell)
    for (let z = box.minZ; z < box.maxZ; z += cell) {
      const c = [[x, z], [x + cell, z], [x + cell, z + cell], [x, z + cell]].map(([px, pz]) => [px, pz, contour(px, pz)]);
      const hs = c.map((p) => p[2]);
      for (let h = Math.ceil(Math.min(...hs) / gap) * gap; h <= Math.max(...hs); h += gap) {
        const cuts = c.flatMap((p, i) => {
          const q = c[(i + 1) % 4];
          if (p[2] >= h === q[2] >= h) return [];
          const t = (h - p[2]) / (q[2] - p[2]);
          return [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]];
        });
        for (let i = 0; i + 1 < cuts.length; i += 2) seg(cuts[i], cuts[i + 1]);
      }
    }
  return out;
}
