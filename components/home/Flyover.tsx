"use client";

import { useRef, type RefObject } from "react";
import { useFrame, Canvas } from "@react-three/fiber";
import { Sky } from "@react-three/drei";
import { MathUtils, Vector3, type PerspectiveCamera } from "three";
import LocationBadge from "../LocationBadge";
import { centroid, locations, sites } from "@/data/campus";
import { heightAt } from "@/lib/terrain";
import Exterior from "../tour/Exterior";
import Trees from "../tour/Trees";

// Latar hero beranda: kamera "drone" mengitari Kampus Bukit Indah, memakai scene yang sama dengan tur.
const site = sites["bukit-indah"];
const b = site.bounds;
const CENTER = { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2 };
const RADIUS = 340; // m dari tengah kampus
const HEIGHT = 95; // m di atas tanah tengah kampus
const LAP = 160; // detik per putaran
const START = 2.4; // rad; cos < 0 dan sin > 0, jadi kamera mulai dari barat daya kampus
const SUN: [number, number, number] = [260, 420, 140]; // posisi mutlak; cahaya mengarah ke titik (0, 0, 0) di dekat tengah kampus

// Gedung yang diberi label: tersebar di keliling kampus supaya labelnya jarang bertumpuk.
const LABELS = ["gku-c", "sport-center", "feb", "teknik-mesin", "fakultas-teknik", "fakultas-hukum"].map((id) => {
  const { name, blocks = [] } = locations.find((l) => l.id === id)!;
  const [x, z] = centroid(blocks.flatMap((b) => b.pts));
  return { id, name, position: [x, heightAt(x, z) + Math.max(...blocks.map((b) => b.h)) + 4, z] as const };
});

let angle = START; // di luar komponen supaya putaran berlanjut saat hero dipasang ulang

function Drone({ moving }: { moving: boolean }) {
  useFrame(({ camera, size }, delta) => {
    if (moving) angle += (Math.min(delta, 0.1) / LAP) * Math.PI * 2;
    const ground = heightAt(CENTER.x, CENTER.z);
    camera.position.set(CENTER.x + Math.cos(angle) * RADIUS, ground + HEIGHT, CENTER.z + Math.sin(angle) * RADIUS);
    // Letak cakrawala dari tepi atas (0..1): langit di atasnya kosong untuk judul, lebih luas di layar pendek atau tegak.
    const { fov, aspect } = camera as PerspectiveCamera;
    const horizon = aspect < 1 ? 0.62 : MathUtils.clamp(440 / size.height, 0.54, 0.62);
    const rise = (2 * horizon - 1) * Math.tan((fov * Math.PI) / 360) * RADIUS;
    camera.lookAt(CENTER.x, ground + HEIGHT + rise, CENTER.z);
  });
  return null;
}

const point = new Vector3();

/** Menempelkan label HTML ke gedungnya tiap frame; label yang akan terpotong tepi layar disembunyikan. */
function PinLabels({ list }: { list: RefObject<HTMLUListElement | null> }) {
  useFrame(({ camera, size }) => {
    camera.updateMatrixWorld(); // Drone baru saja memindahkan kamera di frame ini
    LABELS.forEach((l, i) => {
      const el = list.current?.children[i] as HTMLElement | undefined;
      if (!el) return;
      point.set(...l.position).project(camera);
      const [x, y] = [((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height];
      const half = el.offsetWidth / 2 + 8;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      el.style.opacity = point.z < 1 && x > half && x < size.width - half && y < size.height ? "1" : "0";
    });
  });
  return null;
}

export default function Flyover({ moving, onReady }: { moving: boolean; onReady: () => void }) {
  const labels = useRef<HTMLUListElement>(null);
  return (
    <>
      <Canvas
        shadows
        dpr={[1, 1.5]}
        frameloop={moving ? "always" : "demand"}
        camera={{ fov: 50, near: 1, far: 1600 }}
        onCreated={({ gl }) => {
          gl.shadowMap.autoUpdate = false; // scene diam, cukup satu kali
          gl.shadowMap.needsUpdate = true;
          requestAnimationFrame(onReady);
        }}
        style={{ pointerEvents: "none" }} // hanya latar: klik dan hover tidak menyentuh gedung
        aria-hidden="true"
      >
        <Sky sunPosition={SUN} />
        <fog attach="fog" args={["#d6e6ef", 450, 1300]} />
        <hemisphereLight args={["#eaf3ff", "#b3aa96", 1.6]} />
        <directionalLight
          position={SUN}
          intensity={2.2}
          castShadow
          shadow-mapSize={[4096, 4096]}
          shadow-bias={-0.0005}
          shadow-camera-left={-500}
          shadow-camera-right={500}
          shadow-camera-top={500}
          shadow-camera-bottom={-500}
          shadow-camera-far={1500}
        />
        <Exterior site={site} />
        <Trees site={site} />
        <Drone moving={moving} />
        <PinLabels list={labels} />
      </Canvas>
      <ul ref={labels} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {LABELS.map((l) => (
          <li key={l.id} className="absolute top-0 left-0 flex flex-col items-center opacity-0 transition-opacity duration-150">
            <span className="flex items-center gap-2 rounded-full bg-card py-1 pr-3 pl-1 text-sm font-medium whitespace-nowrap shadow-sm">
              <LocationBadge id={l.id} />
              {l.name}
            </span>
            <span className="h-6 w-px bg-ink/50" />
          </li>
        ))}
      </ul>
    </>
  );
}
