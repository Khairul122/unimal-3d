import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { berita, foto, rubrik } from "./berita.ts";
import { fakultas, prodi } from "./campus.ts";
import { rincian, situsFakultas } from "./prodi.ts";

test("prodi: setiap program punya rincian dan sebaliknya, setiap fakultas punya situs", () => {
  assert.deepEqual(prodi.map((p) => p.id).sort(), Object.keys(rincian).sort());
  for (const f of fakultas) assert.ok(situsFakultas[f.name], f.name);
});

test("berita: alamat unik, terbaru di atas, dan kedua ukuran fotonya ada", () => {
  assert.equal(new Set(berita.map((b) => b.slug)).size, berita.length);
  assert.deepEqual(berita.map((b) => b.tanggal), berita.map((b) => b.tanggal).sort().reverse());
  for (const b of berita) {
    assert.ok(rubrik.includes(b.rubrik));
    assert.ok(existsSync(`public${foto(b)}`) && existsSync(`public${foto(b, true)}`), b.slug);
  }
});
