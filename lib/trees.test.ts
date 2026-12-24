import { test } from "node:test";
import assert from "node:assert/strict";
import { sites } from "../data/campus.ts";
import { distance } from "./collide.ts";
import { treesOf } from "./trees.ts";

for (const site of Object.values(sites)) {
  const { locations, roads, solids } = site;
  const trees = treesOf(site);
  test(`${site.short}: kampus cukup rimbun`, () => {
    assert.ok(trees.length > 1000, `${trees.length} pohon`);
  });

  test(`${site.short}: pohon tidak menempel gedung, tidak di jalan, tidak menutup titik pandang`, () => {
    for (const t of trees) {
      for (const s of solids) assert.ok(distance(t.x, t.z, s) >= 2, `pohon ${t.x},${t.z} menempel gedung`);
      for (const r of roads)
        for (let i = 1; i < r.pts.length; i++) // poligon dua titik = satu ruas jalan
          assert.ok(distance(t.x, t.z, [r.pts[i - 1], r.pts[i]]) >= r.width / 2, `pohon ${t.x},${t.z} di jalan`);
      for (const l of locations) assert.ok(Math.hypot(t.x - l.view.x, t.z - l.view.z) >= 5, `pohon menutup ${l.id}`);
    }
  });
}
