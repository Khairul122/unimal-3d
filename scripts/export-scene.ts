// Menulis adegan kampus (gedung, kontur, jalan, pohon) ke JSON untuk scripts/render-maket.py di Blender,
// supaya render landing page memakai data yang sama persis dengan tur 3D.
//   node scripts/export-scene.ts bukit-indah    -> assets/scene.json
//   node scripts/export-scene.ts reuleut        -> assets/scene-reuleut.json
// Koordinatnya relatif terhadap `origin` kampus, sama dengan geometri di components/tour/Exterior.tsx.
import { mkdirSync, writeFileSync } from "node:fs";
import { locationNumber, sites, type CampusId, type Pt } from "../data/campus.ts";
import { CELL, terrainOf } from "../lib/terrain.ts";
import { treesOf } from "../lib/trees.ts";

const site = sites[process.argv[2] as CampusId];
const { bounds: b, origin: [ox, oz], locations, roads, scenery, sceneryAreas } = site;
const { grid, groundY, heightAt } = terrainOf(site);
const round = (v: number) => Math.round(v * 100) / 100;
const local = (pts: Pt[]) => pts.map(([x, z]) => [x - ox, z - oz].map((v) => Math.round(v * 1e6) / 1e6)); // sisa pembulatan biner dibuang
const out = `assets/scene${site.id === "reuleut" ? "-reuleut" : ""}.json`;
const scene = {
  bounds: { minX: b.minX - ox, minZ: b.minZ - oz, maxX: b.maxX - ox, maxZ: b.maxZ - oz },
  grid: { x0: grid.x0 - ox, z0: grid.z0 - oz, nx: grid.nx, nz: grid.nz, cell: CELL, h: Array.from(grid.h, round) },
  locations: locations.map((l) => ({
    id: l.id,
    number: locationNumber(l.id),
    name: l.name,
    view: { ...l.view, x: round(l.view.x - ox), z: round(l.view.z - oz), y: round(heightAt(l.view.x, l.view.z)) },
    blocks: (l.blocks ?? []).map((b) => ({ ...b, pts: local(b.pts), y: round(groundY(b.pts)) })),
  })),
  scenery: scenery.map((b) => ({ ...b, pts: local(b.pts), y: round(groundY(b.pts)) })),
  areas: sceneryAreas.map((a) => ({ kind: a.kind, pts: local(a.pts), y: round(groundY(a.pts)) })),
  roads: roads.map((r) => ({ ...r, pts: local(r.pts) })),
  trees: treesOf(site).map((t) => ({ ...t, x: round(t.x - ox), z: round(t.z - oz), y: round(heightAt(t.x, t.z)) })),
};
mkdirSync("assets", { recursive: true });
writeFileSync(out, JSON.stringify(scene));
console.log(`${out}: ${scene.locations.length} lokasi, ${scene.scenery.length} bangunan lain, ${scene.trees.length} pohon`);
