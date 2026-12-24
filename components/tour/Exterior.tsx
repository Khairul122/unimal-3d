"use client";

import { useEffect, useState } from "react";
import * as THREE from "three";
import { useCursor } from "@react-three/drei";
import { useThree, type ThreeEvent } from "@react-three/fiber";
import type { CampusId, Pt, Site, Style } from "@/data/campus";
import { inside } from "@/lib/collide";
import { CELL, terrainOf } from "@/lib/terrain";
import { buildingParts, flat, looks, mergeParts, roadGeometry, surface, type Parts } from "./buildings";
import { loadModel, type CampusModel, type Part } from "./model";
import { openPanel, player } from "./store";

// Kampus dibangun langsung dari data OSM, di atas kontur tanah SRTM (lib/terrain.ts).
const INNER = new THREE.Color("#a3c777"); // rumput di area tur
const OUTER = new THREE.Color("#7fa55c"); // rumput di luar area tur
const LAWN = new THREE.Color("#98c26a"); // taman yang dirawat
const FIELD = new THREE.Color("#7fb052"); // rumput lapangan bola
const DRY = new THREE.Color("#c4b77f"); // bercak rumput kering
const DRAG = 6; // px; gerakan lebih dari ini dianggap drag menoleh, bukan klik

type BuildingStyle = keyof typeof looks;

// Lapisan permukaan ditarik ke depan kamera supaya tidak berkedip di kejauhan (z-fighting).
const overlay = (color: string, layer: number) =>
  new THREE.MeshStandardMaterial({ color, polygonOffset: true, polygonOffsetFactor: -layer, polygonOffsetUnits: -layer });

const materials = (lit: boolean) =>
  Object.fromEntries(
    Object.entries(looks).map(([style, l]) => {
      const glow = lit ? { emissive: new THREE.Color("#ffffff"), emissiveIntensity: 0.15 } : {};
      return [
        style,
        {
          walls: new THREE.MeshStandardMaterial({ color: l.wall, ...glow }),
          bands: new THREE.MeshStandardMaterial({ color: l.band, roughness: 0.35, metalness: 0.1 }),
          roof: new THREE.MeshStandardMaterial({ color: l.roof, roughness: 0.7, side: THREE.DoubleSide, ...glow }),
        },
      ];
    }),
  ) as Record<BuildingStyle, Record<keyof Parts, THREE.MeshStandardMaterial>>;

const normal = materials(false);
const highlighted = materials(true);
const terrainMaterial = new THREE.MeshStandardMaterial({ vertexColors: true });
const farMaterial = new THREE.MeshStandardMaterial({ color: OUTER.clone().multiplyScalar(0.72) }) // seterang rumput bertekstur, yang rata-ratanya 0,72;

/** Garis-garis berulang sepanjang jalan: satu piksel per warna, `metres` m untuk satu putaran. */
function stripes(colors: string[], metres: number) {
  const c = new THREE.Color();
  const px = colors.flatMap((hex) => [...c.set(hex || "#ffffff").convertLinearToSRGB().toArray().map((v) => Math.round(v * 255)), hex ? 255 : 0]);
  const t = new THREE.DataTexture(new Uint8Array(px), colors.length, 1);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1 / metres, 1);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

const roadMaterial = overlay("#74726c", 3);
const kerbMaterial = overlay("#ffffff", 2); // kanstin kuning-hitam jalan utama, seperti di foto udara
kerbMaterial.map = stripes(["#e3b62d", "#33322f"], 2);
const dashMaterial = overlay("#ffffff", 4);
dashMaterial.map = stripes(["#e9e6dc", "#e9e6dc", "", "", ""], 6);
dashMaterial.transparent = true;
for (const m of [roadMaterial, kerbMaterial, dashMaterial]) m.side = THREE.DoubleSide;
const surfaceMaterial = Object.fromEntries(Object.entries(surface).map(([k, c]) => [k, overlay(c, 1)]));

/** Mesh tanah dari grid tinggi; segitiga dibelah sama seperti heightAt supaya pemain menapak tepat di permukaan. */
function terrainGeometry({ bounds: b, locations, sceneryAreas }: Site, { x0, z0, nx, nz, h }: ReturnType<typeof terrainOf>["grid"]) {
  const lawns = sceneryAreas.filter((a) => a.kind === "grass"); // dicat ke warna tanah karena mengikuti kontur
  const fields = locations.flatMap((l) => l.blocks ?? []).filter((b) => b.style === "lapangan");
  const pos = new Float32Array(nx * nz * 3);
  const col = new Float32Array(nx * nz * 3);
  const uv = new Float32Array(nx * nz * 2); // meter, untuk tekstur rumput
  const c = new THREE.Color();
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const [x, z, k] = [x0 + i * CELL, z0 + j * CELL, j * nx + i];
      pos.set([x, h[k], z], k * 3);
      const out = Math.max(b.minX - x, x - b.maxX, b.minZ - z, z - b.maxZ); // m di luar area tur
      c.lerpColors(INNER, OUTER, Math.max(0, Math.min(1, out / 30)));
      // Tiga gelombang bertumpuk cukup untuk bercak yang tidak tampak berulang di area seluas ini.
      const patch = Math.sin(x * 0.061 + Math.sin(z * 0.043) * 2) + Math.sin(z * 0.078 + Math.sin(x * 0.029) * 2.4) + Math.sin((x + z) * 0.17);
      c.lerp(DRY, THREE.MathUtils.smoothstep(patch, 0.4, 2.4) * 0.65 * Math.max(0, 1 - Math.max(0, out) / 30));
      if (lawns.some((a) => inside(x, z, a.pts))) c.lerp(LAWN, 0.7);
      if (fields.some((f) => inside(x, z, f.pts))) c.lerp(FIELD, 0.75);
      col.set(c.toArray(), k * 3);
      uv.set([x, z], k * 2);
    }
  const index: number[] = [];
  for (let j = 0; j < nz - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const a = j * nx + i;
      index.push(a, a + nx, a + 1, a + 1, a + nx, a + nx + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

const rect = (x0: number, z0: number, x1: number, z1: number): Pt[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

/** Semua geometri satu kampus, relatif terhadap `site.origin` (lihat Site). */
function build(site: Site) {
  const { bounds: b, origin, locations, roads, scenery, sceneryAreas } = site;
  const { grid, groundY, heightAt } = terrainOf(site);
  const local = <T extends THREE.BufferGeometry>(g: T): T => g.translate(-origin[0], 0, -origin[1]);
  const localParts = (p: Parts): Parts => ({ walls: local(p.walls), bands: local(p.bands), roof: local(p.roof) });
  const center = { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
  const mainRoads = roads.filter((r) => r.width >= 6);
  return {
    terrain: local(terrainGeometry(site, grid)),
    // Dataran di luar grid tanah: persegi besar berlubang seukuran grid (tepi grid memudar ke tinggi 0).
    far: local(
      flat(
        rect(center.x - 4000, center.z - 4000, center.x + 4000, center.z + 4000),
        -0.05,
        rect(grid.x0 + 2, grid.z0 + 2, grid.x0 + (grid.nx - 1) * CELL - 2, grid.z0 + (grid.nz - 1) * CELL - 2),
      ),
    ),
    kerb: local(roadGeometry(mainRoads.map((r) => ({ ...r, width: r.width + 0.7 })), heightAt, 0.1, CELL)),
    road: local(roadGeometry(roads, heightAt, 0.12, CELL)),
    dash: local(roadGeometry(mainRoads.map((r) => ({ ...r, width: 0.16 })), heightAt, 0.13, CELL, false)),
    scenery: [...new Set(scenery.map((s) => s.style as BuildingStyle))].map((style) => ({
      style,
      parts: localParts(mergeParts(scenery.filter((s) => s.style === style).map((s) => buildingParts(s, groundY(s.pts))))),
    })),
    areas: sceneryAreas.filter((a) => a.kind !== "grass").map((a) => ({ kind: a.kind, geometry: local(flat(a.pts, groundY(a.pts) + 0.02)) })),
    locations: locations.map((l) => ({
      id: l.id,
      buildings: (l.blocks ?? [])
        .filter((b) => b.h > 0)
        .map((b) => ({ style: b.style as BuildingStyle, parts: localParts(buildingParts(b, groundY(b.pts))) })),
      areas: (l.blocks ?? [])
        .filter((b) => b.h === 0)
        .map((b) => ({ style: b.style as Style, geometry: local(flat(b.pts, groundY(b.pts) + 0.03)) })),
    })),
  };
}
const built: Partial<Record<CampusId, ReturnType<typeof build>>> = {};
const meshesOf = (site: Site) => (built[site.id] ??= build(site)); // dihitung sekali per kampus

const walkTo = (e: ThreeEvent<MouseEvent>) => {
  if (e.delta > DRAG) return;
  player.target = { x: e.point.x, z: e.point.z };
};

/** Gedung sederhana dari poligon. Setelah model Blender datang ia disembunyikan, tetapi tetap menangkap klik dan hover. */
function Building({ parts, style, lit, hidden }: { parts: Parts; style: BuildingStyle; lit?: boolean; hidden: boolean }) {
  const m = lit ? highlighted[style] : normal[style];
  return (
    <group visible={!hidden}>
      <mesh geometry={parts.walls} material={m.walls} castShadow receiveShadow />
      <mesh geometry={parts.bands} material={m.bands} />
      <mesh geometry={parts.roof} material={m.roof} castShadow receiveShadow />
    </group>
  );
}

const Model = ({ parts, lit }: { parts: Part[]; lit?: boolean }) =>
  parts.map((p, i) => <mesh key={i} geometry={p.geometry} material={lit ? p.lit : p.plain} castShadow={!p.plain.transparent} receiveShadow raycast={() => null} />);

/** Model bertekstur; null selama diunduh atau jika gagal. */
function useModel(site: CampusId) {
  const get = useThree((s) => s.get);
  const [model, setModel] = useState<CampusModel | null>(null);
  useEffect(() => {
    let mounted = true;
    loadModel(site).then(
      (m) => {
        if (!mounted) return;
        const { parking, pitch, plaza } = surfaceMaterial;
        for (const [material, map] of [[terrainMaterial, m.grass], [pitch, m.grass], [roadMaterial, m.asphalt], [parking, m.asphalt], [plaza, m.concrete]] as const) {
          material.map = map;
          material.needsUpdate = true;
        }
        setModel(m);
      },
      (e) => console.error("Model kampus gagal dimuat, memakai gedung sederhana.", e),
    );
    return () => {
      mounted = false;
    };
  }, [site]);
  useEffect(() => {
    const { gl, invalidate } = get();
    gl.shadowMap.needsUpdate = true; // peta 3D hanya menghitung bayangan dan menggambar saat diminta
    invalidate();
  }, [get, model]);
  return model;
}

/**
 * Di tur: klik tanah untuk berjalan, klik gedung membuka panel. Dengan `onPick` (peta 3D) yang bisa diklik gedung dan lapangannya.
 * Pasang dengan key={site.id}, supaya model kampus sebelumnya tidak sempat tampil di kampus yang baru.
 */
export default function Exterior({ site, onPick }: { site: Site; onPick?: (id: string) => void }) {
  const ground = onPick ? undefined : walkTo;
  const pick = onPick ?? openPanel;
  const [hover, setHover] = useState<string | null>(null);
  useCursor(hover !== null);
  const model = useModel(site.id);
  const paved = model?.parts.halaman; // halaman beton berkanstin dan pulau rumputnya, di kampus yang modelnya punya
  const mesh = meshesOf(site);
  const target = (id: string) => ({
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      if (e.delta <= DRAG) pick(id);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHover(id);
    },
    onPointerOut: () => setHover((h) => (h === id ? null : h)),
  });

  return (
    <group position={[site.origin[0], 0, site.origin[1]]}>
      {/* Dataran jauh di luar grid tanah, lalu tanah berkontur */}
      <mesh geometry={mesh.far} material={farMaterial} receiveShadow onClick={ground} />
      <mesh geometry={mesh.terrain} material={terrainMaterial} receiveShadow onClick={ground} />

      {mesh.areas.map((a, i) => (
        <mesh key={i} visible={!(paved && a.kind === "parking")} geometry={a.geometry} material={surfaceMaterial[a.kind]} receiveShadow onClick={ground} />
      ))}
      {paved && <Model parts={paved} />}
      <mesh geometry={mesh.kerb} material={kerbMaterial} receiveShadow onClick={ground} />
      <mesh geometry={mesh.road} material={roadMaterial} receiveShadow onClick={ground} />
      <mesh geometry={mesh.dash} material={dashMaterial} receiveShadow onClick={ground} />

      {/* Bangunan lain: ditabrak, tidak bisa diklik, dan menahan klik supaya tidak tembus ke tanah di belakangnya. */}
      <group onClick={(e) => e.stopPropagation()}>
        {mesh.scenery.map((s) => (
          <Building key={s.style} parts={s.parts} style={s.style} hidden={!!model} />
        ))}
        {model && <Model parts={model.parts.lain} />}
      </group>

      {mesh.locations.map((l) => (
        <group key={l.id}>
          {l.areas.map((a, i) => (
            // Lapangan dan halaman digantikan modelnya, tetapi tetap menangkap klik.
            <mesh key={i} visible={!(a.style === "lapangan" ? model : paved)} geometry={a.geometry} material={surfaceMaterial[a.style]} receiveShadow {...(onPick ? target(l.id) : { onClick: walkTo })} />
          ))}
          {l.buildings.length > 0 && (
            <group name={`loc:${l.id}`} {...target(l.id)}>
              {l.buildings.map((b, i) => (
                <Building key={i} parts={b.parts} style={b.style} lit={hover === l.id} hidden={!!model} />
              ))}
              {model && <Model parts={model.parts[`loc:${l.id}`]} lit={hover === l.id} />}
            </group>
          )}
        </group>
      ))}
    </group>
  );
}
