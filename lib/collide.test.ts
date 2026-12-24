import { test } from "node:test";
import assert from "node:assert/strict";
import { collide, distance, inside, move } from "./collide.ts";
import type { Pt } from "../data/osm.ts";

const square: Pt[] = [[0, 0], [10, 0], [10, 10], [0, 10]];
const diamond: Pt[] = [[0, -10], [10, 0], [0, 10], [-10, 0]]; // persegi diputar 45°
const ell: Pt[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 10], [0, 10]]; // bentuk L, cekung
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`);

test("titik jauh tidak berubah", () => {
  assert.deepEqual(collide(-5, 5, 0.3, [square]), [-5, 5]);
});

test("titik menempel sisi didorong tepat sejauh r", () => {
  const [x, z] = collide(-0.1, 5, 0.3, [square]);
  near(x, -0.3);
  near(z, 5);
});

test("titik di dalam keluar lewat sisi terdekat", () => {
  const [x, z] = collide(9, 5, 0.3, [square]);
  near(x, 10.3);
  near(z, 5);
  const [x2, z2] = collide(5, 0.5, 0.3, [square]);
  near(x2, 5);
  near(z2, -0.3);
});

test("titik dekat sudut didorong diagonal", () => {
  const [x, z] = collide(-0.1, -0.1, 0.3, [square]);
  near(Math.hypot(x, z), 0.3);
  near(x, z);
});

test("gedung miring: titik di dalam keluar tegak lurus sisi miring", () => {
  const [x, z] = collide(4, 4, 0.3, [diamond]);
  near(x + z, 10 + 0.3 * Math.SQRT2); // jarak ke sisi x + z = 10 tepat r
  near(x, z);
});

test("poligon cekung: sudut dalam bentuk L bisa dilewati", () => {
  assert.ok(!inside(7, 7, ell));
  assert.deepEqual(collide(7, 7, 0.3, [ell]), [7, 7]);
  near(distance(7, 7, ell), 3);
  assert.equal(distance(2, 8, ell), 0);
});

test("titik tepat di garis tepi didorong keluar", () => {
  const [x, z] = collide(10, 5, 0.3, [square]);
  near(x, 10.3);
  near(z, 5);
});

test("pagar tipis tidak tertembus saat berlari pada 10 fps", () => {
  const fence: Pt[] = [[-0.1, 0], [0.1, 0], [0.1, 10], [-0.1, 10]];
  for (let start = -2; start < -0.4; start += 0.1) {
    let at = { x: start, z: 5 };
    for (let i = 0; i < 5; i++) {
      const [x, z] = move(at, at.x + 0.9, at.z, 0.3, [fence]);
      at = { x, z };
    }
    near(at.x, -0.4);
  }
});
