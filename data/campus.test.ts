import { test } from "node:test";
import assert from "node:assert/strict";
import { fakultas, locations, locationNumber, prodi, siteAt, sites, type Box, type Pose, type Pt } from "./campus.ts";
import { collide, inside } from "../lib/collide.ts";

const locationIds = new Set(locations.map((l) => l.id));
const prodiIds = new Set(prodi.map((p) => p.id));
const within = (b: Box, x: number, z: number) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
const boxPts = (b: Box): Pt[] => [[b.minX, b.minZ], [b.maxX, b.minZ], [b.maxX, b.maxZ], [b.minX, b.maxZ]];

test("ID lokasi dan prodi unik", () => {
  assert.equal(locationIds.size, locations.length);
  assert.equal(prodiIds.size, prodi.length);
});

test("titik awal dan semua perhentian rute tur ada", () => {
  for (const { start, tourRoute, locations } of Object.values(sites))
    for (const id of [start, ...tourRoute]) assert.ok(locations.some((l) => l.id === id), `rute tur: ${id}`);
});

test("semua prodi yang dirujuk lokasi ada", () => {
  for (const l of locations) for (const id of l.prodi ?? []) assert.ok(prodiIds.has(id), `${l.id} → ${id}`);
});

test("setiap lokasi tercatat di kampus tempat ia berdiri, bernomor urut, dan setiap fakultas punya gedung", () => {
  for (const s of Object.values(sites)) {
    s.locations.forEach((l, i) => assert.equal(locationNumber(l.id), i + 1));
    for (const l of s.locations) assert.ok(l.campus === s.id && siteAt(l.view.x) === s, l.id);
  }
  for (const f of fakultas) assert.ok(f.building, f.name);
});

test("titik pandang dan titik keluar tidak menempel atau masuk ke gedung", () => {
  const poses: [string, Pose][] = locations.flatMap((l) => [
    [`${l.id}.view`, l.view] as [string, Pose],
    ...(l.interior ? [[`${l.id}.interior.exit`, l.interior.exit] as [string, Pose]] : []),
  ]);
  for (const [name, p] of poses) {
    assert.deepEqual(collide(p.x, p.z, 0.3, siteAt(p.x).solids), [p.x, p.z], name);
  }
});

test("semua gedung dan titik pandang ada di dalam batas kampus", () => {
  for (const { bounds, locations } of Object.values(sites))
    for (const l of locations) {
      assert.ok(within(bounds, l.view.x, l.view.z), `${l.id}.view (${l.view.x}, ${l.view.z})`);
      for (const b of l.blocks ?? []) for (const [x, z] of b.pts) assert.ok(within(bounds, x, z), `${l.id} (${x}, ${z})`);
    }
});

test("titik masuk interior ada di dalam ruangan dan tidak menabrak perabot", () => {
  for (const l of locations) {
    if (!l.interior) continue;
    const { bounds, blocks = [], spawn } = l.interior;
    assert.ok(within(bounds, spawn.x, spawn.z), `${l.id}.spawn di luar ruangan`);
    assert.deepEqual(collide(spawn.x, spawn.z, 0.3, blocks.map(boxPts)), [spawn.x, spawn.z], `${l.id}.spawn`);
  }
});

test("bangunan yang berbeda tidak saling menembus", () => {
  for (const s of Object.values(sites)) {
    const all = [...s.locations.flatMap((l) => (l.blocks ?? []).map((b) => ({ id: l.id, ...b }))), ...s.scenery.map((b, i) => ({ id: `lain:${i}`, ...b }))]
      .filter((b) => b.h > 0)
      .map((b) => ({ ...b, xs: b.pts.map((p) => p[0]), zs: b.pts.map((p) => p[1]) }));
    all.forEach((a, i) =>
      all.slice(i + 1).forEach((b) => {
        if (a.id === b.id) return; // satu kompleks boleh menyambung
        let area = 0;
        const x1 = Math.min(Math.max(...a.xs), Math.max(...b.xs));
        const z1 = Math.min(Math.max(...a.zs), Math.max(...b.zs));
        for (let x = Math.max(Math.min(...a.xs), Math.min(...b.xs)) + 0.25; x < x1; x += 0.5)
          for (let z = Math.max(Math.min(...a.zs), Math.min(...b.zs)) + 0.25; z < z1; z += 0.5) if (inside(x, z, a.pts) && inside(x, z, b.pts)) area += 0.25;
        assert.ok(area < 1, `${a.id} dan ${b.id} bertumpuk ${area} m2`);
      }),
    );
  }
});
