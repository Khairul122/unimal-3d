import { test } from "node:test";
import assert from "node:assert/strict";
import { sites } from "../data/campus.ts";
import { CELL, groundY, heightAt, SINK, terrainOf } from "./terrain.ts";

for (const site of Object.values(sites)) {
  const { locations, solids } = site;
  const { grid } = terrainOf(site);

  test(`${site.short}: kampus berbukit, tapi tidak bergerigi`, () => {
    const h = [...grid.h];
    const relief = Math.max(...h) - Math.min(...h);
    assert.ok(relief > 15 && relief < 80, `beda tinggi ${relief.toFixed(1)} m`);
    let steepest = 0;
    for (let j = 0; j < grid.nz; j++)
      for (let i = 1; i < grid.nx; i++) steepest = Math.max(steepest, Math.abs(h[j * grid.nx + i] - h[j * grid.nx + i - 1]) / CELL);
    assert.ok(steepest < 0.8, `lereng tercuram ${(steepest * 100).toFixed(0)}%`);
  });

  test(`${site.short}: tanah menyambung ke dataran datar di luar grid`, () => {
    const xEnd = grid.x0 + (grid.nx - 1) * CELL;
    const z = grid.z0 + (grid.nz * CELL) / 2;
    assert.equal(heightAt(grid.x0 - 10, z), 0);
    assert.ok(Math.abs(heightAt(grid.x0 + 1, z)) < 0.1);
    assert.ok(Math.abs(heightAt(xEnd - 1, z)) < 0.1);
  });

  test(`${site.short}: gedung tidak melayang: tanah di tiap sudutnya di atas dasar dinding`, () => {
    for (const pts of solids) {
      const floor = groundY(pts) - SINK;
      for (const [x, z] of pts) assert.ok(heightAt(x, z) >= floor, `sudut ${x},${z} di bawah dasar dinding`);
    }
  });

  test(`${site.short}: titik pandang berdiri di teras lokasinya`, () => {
    for (const l of locations) {
      if (!l.blocks) continue;
      const y = groundY(l.blocks[0].pts);
      // Teras lokasi tetangga boleh menggeser sedikit; yang penting gedung tidak tertutup tanggul setinggi mata.
      assert.ok(Math.abs(heightAt(l.view.x, l.view.z) - y) < 0.5, `${l.id}: titik pandang tidak di teras`);
    }
  });
}
