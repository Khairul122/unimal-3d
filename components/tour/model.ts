import * as THREE from "three";
import type { CampusId } from "@/data/campus";

// Model kampus bertekstur dari Blender (scripts/render-maket.py -- glb) beserta tekstur tanahnya.
// Sebelum selesai diunduh, atau jika gagal, Exterior tetap menggambar gedung sederhana dari poligon.

// Ganti versinya setiap model diekspor ulang, supaya cache lama tidak terpakai.
const MODEL: Record<CampusId, string> = { "bukit-indah": "/models/kampus.v5.glb", reuleut: "/models/reuleut.v3.glb" };

export type Part = { geometry: THREE.BufferGeometry; plain: THREE.Material; lit: THREE.Material };
/** `parts` per nama node: `loc:<id>` untuk lokasi, `lain` untuk bangunan lain, `halaman` untuk lantai luar (hanya Reuleut). */
export type CampusModel = { parts: Record<string, Part[]>; grass: THREE.Texture; asphalt: THREE.Texture; concrete: THREE.Texture };

/** Tekstur berulang dengan koordinat dalam meter. */
async function tile(name: string, metres: number) {
  const t = await new THREE.TextureLoader().loadAsync(`/textures/${name}.webp`);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.setScalar(1 / metres);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16; // tanah hampir selalu dilihat dari sudut landai
  return t;
}

async function load(site: CampusId): Promise<CampusModel> {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import("three/examples/jsm/loaders/GLTFLoader.js"),
    import("three/examples/jsm/libs/meshopt_decoder.module.js"),
  ]);
  const [{ scene }, grass, asphalt, concrete] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(MODEL[site]),
    tile("rumput", 6),
    tile("aspal", 8),
    tile("lantai", 12),
  ]);
  const lit = new Map<THREE.Material, THREE.Material>();
  const parts: CampusModel["parts"] = {};
  for (const node of scene.children)
    node.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const plain = o.material as THREE.MeshStandardMaterial;
      if (plain.map) plain.map.anisotropy = 8; // garis atap dan jendela tetap tajam dari sudut landai
      if (!lit.has(plain)) {
        const glow = plain.clone();
        glow.emissive.set("#ffffff");
        glow.emissiveIntensity = 0.12;
        lit.set(plain, glow);
      }
      (parts[node.userData.name] ??= []).push({ geometry: o.geometry, plain, lit: lit.get(plain)! });
    });
  return { parts, grass, asphalt, concrete };
}

const models: Partial<Record<CampusId, Promise<CampusModel>>> = {};
/** Diunduh sekali per kunjungan; unduhan yang gagal dicoba lagi saat halaman 3D dibuka berikutnya. */
export const loadModel = (site: CampusId) =>
  (models[site] ??= load(site).catch((e) => {
    delete models[site];
    throw e;
  }));
