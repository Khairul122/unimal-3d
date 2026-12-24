"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { NeutralToneMapping, type DirectionalLight } from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, Sky } from "@react-three/drei";
import { siteAt, sites } from "@/data/campus";
import { fromLatLng } from "@/lib/geo";
import { heightAt } from "@/lib/terrain";
import { hasWebGL2 } from "@/lib/webgl";
import Exterior from "./Exterior";
import Hud from "./Hud";
import InfoPanel from "./InfoPanel";
import Player from "./Player";
import Trees from "./Trees";
import { locationById, player, setPose, useTour } from "./store";

const SUN: [number, number, number] = [60, 170, 35]; // arah matahari relatif terhadap pemain; 5° LU, matahari tinggi
const SHADOW_EXTENT = 90; // m di sekitar pemain; kampus terlalu luas untuk satu peta bayangan tajam

const SUN_STEP = 10; // m; matahari pindah sekali tiap 10 m, bukan tiap langkah, supaya tepi bayangan tidak bergetar saat berjalan

/** Matahari ikut bergerak bersama pemain supaya bayangan di sekitarnya tetap tajam. */
function Sun({ shadows }: { shadows: boolean }) {
  const light = useRef<DirectionalLight>(null);
  useFrame(() => {
    const l = light.current;
    if (!l) return;
    const x = Math.round(player.x / SUN_STEP) * SUN_STEP;
    const z = Math.round(player.z / SUN_STEP) * SUN_STEP;
    const y = heightAt(x, z);
    l.position.set(x + SUN[0], y + SUN[1], z + SUN[2]);
    l.target.position.set(x, y, z);
    l.target.updateMatrixWorld();
  });
  return (
    <directionalLight
      ref={light}
      intensity={2.4}
      castShadow={shadows}
      shadow-mapSize={[2048, 2048]}
      shadow-bias={-0.0005}
      shadow-normalBias={0.08} // ± satu piksel peta bayangan: tanpa ini dinding yang hampir sejajar sinar matahari berbintik
      shadow-camera-left={-SHADOW_EXTENT}
      shadow-camera-right={SHADOW_EXTENT}
      shadow-camera-top={SHADOW_EXTENT}
      shadow-camera-bottom={-SHADOW_EXTENT}
      shadow-camera-near={1}
      shadow-camera-far={450}
    />
  );
}

export default function Tour() {
  const [webgl] = useState(hasWebGL2);
  const [shadows] = useState(() => window.matchMedia("(pointer: fine)").matches); // bayangan hanya di desktop
  const [dpr, setDpr] = useState(1.5);
  const fading = useTour((s) => s.fading);
  const site = sites[useTour((s) => s.site)];

  // Posisi awal dari ?lokasi=<id> atau ?titik=<lintang,bujur>. Jika tidak ada atau tidak dikenal, mulai di pintu masuk
  // Bukit Indah, atau Reuleut dengan ?kampus=reuleut.
  // Berjalan sebelum frame pertama dirender.
  useLayoutEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const requested = locationById(query.get("lokasi"));
    const [lat, lng] = (query.get("titik") ?? "").split(",").map(Number); // titik bebas yang dipilih di /peta
    const [x, z] = lat && lng ? fromLatLng(lat, lng) : [NaN, NaN];
    const { minX, minZ, maxX, maxZ } = siteAt(x).bounds;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) setPose({ x, z, yaw: 0 });
    else setPose((requested ?? locationById(sites[query.get("kampus") === "reuleut" ? "reuleut" : "bukit-indah"].start)!).view);
    useTour.setState({ panelId: requested?.id ?? null, nearId: null, status: "", fading: false });
  }, []);

  if (!webgl) {
    return (
      <div className="absolute inset-0 grid place-items-center px-4 text-center">
        <div>
          <p className="font-display text-2xl">Browser ini belum bisa menampilkan tur 3D</p>
          <p className="mt-2 text-muted">Anda tetap dapat melihat denah dan keterangan setiap gedung.</p>
          <Link href="/peta" className="mt-6 inline-block rounded-md bg-accent px-5 py-3 font-medium text-accent-ink">
            Buka peta & fasilitas
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#d6e6ef]">
      <Canvas
        shadows={shadows}
        dpr={[1, dpr]}
        camera={{ fov: 70, near: 0.15, far: 900 }} // near sejauh mungkin tanpa menembus dinding (badan pemain 0,3 m): kedalaman lebih teliti
        gl={{ toneMapping: NeutralToneMapping }} // warna dinding tetap seperti di foto; ACES bawaan menggelapkannya
        style={{ touchAction: "none" }}
        aria-hidden="true"
      >
        <PerformanceMonitor onDecline={() => setDpr(1)} />
        <Sky sunPosition={SUN} />
        <fog attach="fog" args={["#d6e6ef", 160, 520]} />
        <hemisphereLight args={["#eaf3ff", "#c4bda9", 2.7]} />
        <Sun shadows={shadows} />
        <Exterior key={site.id} site={site} />
        <Trees site={site} />
        <Player />
      </Canvas>

      <Hud />
      <InfoPanel />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-black transition-opacity duration-200 ${fading ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
