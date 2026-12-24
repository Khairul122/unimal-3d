"use client";

import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Canvas, useThree } from "@react-three/fiber";
import Exterior from "../tour/Exterior";
import Trees from "../tour/Trees";
import { sites, type CampusId } from "@/data/campus";
import { axes, FOV } from "@/lib/camera";
import { heightAt } from "@/lib/terrain";
import type { Engine } from "./engine";

const SUN: [number, number, number] = [260, 420, 140];
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const back = new THREE.Vector3();
const basis = new THREE.Matrix4();
const { smoothstep } = THREE.MathUtils;

/** Meniru kamera mesin peta. Makin tegak lurus, bukit, gedung, dan pohon makin pipih sampai rata dengan denah. */
function Rig({ engine, campus, view, onPick }: { engine: Engine; campus: CampusId; view: RefObject<HTMLDivElement | null>; onPick: (id: string) => void }) {
  const site = sites[campus];
  const { bounds: b, origin: [ox, oz] } = site;
  const reach = Math.max(ox - b.minX, b.maxX - ox, oz - b.minZ, b.maxZ - oz); // m, bayangan mencakup seluruh kampus
  const get = useThree((s) => s.get);
  const world = useRef<THREE.Group>(null);
  const sun = useRef<THREE.DirectionalLight>(null);

  useEffect(() => {
    let last = -1;
    engine.setScene({
      height: heightAt,
      render(v, f, solid, level) {
        if (!world.current || !sun.current || !view.current) return;
        view.current.style.opacity = String(smoothstep(solid, 0, 0.3));
        if (!solid && !last) return; // denah menutup penuh: tidak ada yang perlu digambar
        const { gl, scene, camera: c, advance, setEvents } = get();
        const camera = c as THREE.PerspectiveCamera;
        const a = axes(v);
        basis.makeBasis(right.fromArray(a.right), up.fromArray(a.up), back.fromArray(a.back));
        camera.quaternion.setFromRotationMatrix(basis);
        camera.position.set(v.x, level, v.z).addScaledVector(back, v.d);
        Object.assign(camera, { fov: FOV, aspect: f.w / f.h, near: v.d * 0.05, far: 6000 });
        camera.updateProjectionMatrix();
        // Titik tengah kamera bukan tengah kanvas selama sebagian peta tertutup lembar daftar.
        camera.projectionMatrix.elements[8] = 1 - (2 * f.cx) / f.w;
        camera.projectionMatrix.elements[9] = (2 * f.cy) / f.h - 1;
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
        camera.updateMatrixWorld();

        world.current.scale.y = Math.max(solid, 0.001);
        sun.current.shadow.intensity = smoothstep(solid, 0.4, 1);
        if (solid !== last) {
          gl.shadowMap.needsUpdate = true;
          setEvents({ enabled: solid > 0.5 }); // saat 2D yang diklik adalah denah
        }
        last = solid;
        const fog = scene.fog as THREE.Fog;
        fog.near = v.d + 350;
        fog.far = v.d + 1500;
        advance(performance.now()); // digambar di frame yang sama dengan pin dan denah
      },
    });
    return () => engine.setScene(null);
  }, [engine, get, view]);

  // Matahari dipasang ulang (key) untuk tiap kampus dan diarahkan ke tengahnya.
  useEffect(() => {
    const { target } = sun.current!;
    target.position.set(ox, 0, oz);
    target.updateMatrixWorld();
    const { gl, invalidate } = get();
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [get, ox, oz]);

  return (
    <>
      <directionalLight
        key={campus}
        ref={sun}
        position={[ox + SUN[0], SUN[1], oz + SUN[2]]}
        intensity={2.4}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-bias={-0.0005}
        shadow-normalBias={0.25} // ± satu piksel peta bayangan, lihat Tour.tsx
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-far={1500}
      />
      <group ref={world}>
        <Exterior key={campus} site={site} onPick={onPick} />
        <Trees site={site} />
      </group>
    </>
  );
}

export default function MapScene({ engine, campus, stage, onPick }: { engine: Engine; campus: CampusId; stage: RefObject<HTMLDivElement | null>; onPick: (id: string) => void }) {
  const view = useRef<HTMLDivElement>(null);
  return (
    <div ref={view} aria-hidden="true" className="absolute inset-0 -z-10 opacity-0">
      <Canvas
        shadows={window.matchMedia("(pointer: fine)").matches}
        dpr={[1, 1.5]}
        frameloop="demand"
        gl={{ toneMapping: THREE.NeutralToneMapping }} // sama dengan tur
        camera={{ manual: true }}
        eventSource={stage as RefObject<HTMLElement>}
        onCreated={({ gl, setEvents }) => {
          gl.shadowMap.autoUpdate = false; // dihitung ulang hanya saat tinggi scene berubah
          setEvents({
            // Pointer bisa berada di atas pin, jadi posisinya dihitung dari kanvas, bukan dari elemen itu.
            compute: (e, s) => {
              const r = gl.domElement.getBoundingClientRect();
              s.pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
              s.raycaster.setFromCamera(s.pointer, s.camera);
            },
          });
        }}
      >
        <color attach="background" args={["#d6e6ef"]} />
        <fog attach="fog" args={["#d6e6ef", 2000, 4000]} />
        <hemisphereLight args={["#eaf3ff", "#c4bda9", 2.7]} />
        <Rig engine={engine} campus={campus} view={view} onPick={onPick} />
      </Canvas>
    </div>
  );
}
