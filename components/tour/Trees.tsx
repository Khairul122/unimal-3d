"use client";

import * as THREE from "three";
import type { CampusId, Site } from "@/data/campus";
import { heightAt } from "@/lib/terrain";
import { treesOf } from "@/lib/trees";

// Ribuan pohon dalam dua InstancedMesh (batang + tajuk): dua draw call untuk seluruh kampus.
// ponytail: pohon tidak ditabrak, supaya klik-untuk-berjalan tidak tersangkut batang; tambahkan
// ke tabrakan dengan grid spasial jika ternyata mengganggu.

const trunk = new THREE.CylinderGeometry(0.18, 0.28, 1, 6, 1, true).translate(0, 0.5, 0); // tanpa tutup: ujungnya di dalam tajuk dan tanah
const bark = new THREE.MeshStandardMaterial({ color: "#6b4f3a" });
const crown = new THREE.IcosahedronGeometry(1, 0);
const leaves = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 });
const dark = new THREE.Color("#2f6a2c");
const light = new THREE.Color("#6f9f45");
const up = new THREE.Vector3(0, 1, 0);

function build(site: Site) {
  const trees = treesOf(site);
  const [ox, oz] = site.origin;
  const trunks = new THREE.InstancedMesh(trunk, bark, trees.length);
  const crowns = new THREE.InstancedMesh(crown, leaves, trees.length);
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const color = new THREE.Color();
  trees.forEach((t, i) => {
    const h = 3.2 * t.s; // tinggi batang sampai tajuk
    const r = 2.6 * t.s; // jari-jari tajuk
    const y = heightAt(t.x, t.z) - 0.3; // batang sedikit tertanam supaya tidak melayang di lereng
    matrix.compose(new THREE.Vector3(t.x - ox, y, t.z - oz), spin.identity(), new THREE.Vector3(t.s, h, t.s));
    trunks.setMatrixAt(i, matrix);
    spin.setFromAxisAngle(up, t.tint * Math.PI * 2); // putar tajuk supaya tidak kembar
    matrix.compose(new THREE.Vector3(t.x - ox, y + h + r * 0.6, t.z - oz), spin, new THREE.Vector3(r, r * 0.85, r));
    crowns.setMatrixAt(i, matrix);
    crowns.setColorAt(i, color.lerpColors(dark, light, t.tint));
  });
  for (const m of [trunks, crowns]) {
    m.castShadow = true;
    m.receiveShadow = true;
    m.computeBoundingSphere();
  }
  return { trunks, crowns };
}
const built: Partial<Record<CampusId, ReturnType<typeof build>>> = {};

export default function Trees({ site }: { site: Site }) {
  const { trunks, crowns } = (built[site.id] ??= build(site));
  return (
    <group position={[site.origin[0], 0, site.origin[1]]}>
      <primitive object={trunks} />
      <primitive object={crowns} />
    </group>
  );
}
