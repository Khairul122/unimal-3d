"use client";

import { useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { campus, sites, type Location } from "@/data/campus";
import { distance, move } from "@/lib/collide";
import { heightAt } from "@/lib/terrain";
import { player, useTour } from "./store";

const RADIUS = 0.3; // m, lebar badan pemain
const EYE = 1.6; // m, tinggi mata
const WALK = 4; // m/detik
const RUN = 9; // m/detik, tahan Shift
const TURN = 1.8; // rad/detik, panah kiri/kanan
const LOOK = 0.004; // rad per piksel drag
const MAX_PITCH = Math.PI / 3;
const SETTLE = 10; // per detik; tinggi mata menyusul tanah dengan halus, tidak tersentak di tepi teras

let eyeY = NaN; // tinggi mata saat ini; NaN = belum ada, langsung menempel tanah

const keys = new Set<string>();
const pressed = (...codes: string[]) => codes.some((c) => keys.has(c));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

const typing = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

/** Jarak ke lokasi: ke badan gedung terdekat (0 di dalam area terbuka) atau ke titik pandangnya, mana yang lebih dekat. */
function distanceTo(l: Location, x: number, z: number) {
  return Math.min(Math.hypot(x - l.view.x, z - l.view.z), ...(l.blocks ?? []).map((b) => distance(x, z, b.pts)));
}

export default function Player() {
  const gl = useThree((s) => s.gl);

  useEffect(() => {
    const el = gl.domElement;
    let drag: { id: number; x: number; y: number } | null = null;

    const keyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      keys.add(e.code);
    };
    const keyUp = (e: KeyboardEvent) => keys.delete(e.code);
    const clearKeys = () => keys.clear();

    // Drag untuk menoleh. Model "pegang dunia": seret ke kanan, pandangan berputar ke kiri.
    const pointerDown = (e: PointerEvent) => {
      if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      el.setPointerCapture(e.pointerId);
    };
    const pointerMove = (e: PointerEvent) => {
      if (drag?.id !== e.pointerId) return;
      player.yaw += (e.clientX - drag.x) * LOOK;
      player.pitch = clamp(player.pitch + (e.clientY - drag.y) * LOOK, -MAX_PITCH, MAX_PITCH);
      drag.x = e.clientX;
      drag.y = e.clientY;
    };
    const pointerUp = (e: PointerEvent) => {
      if (drag?.id === e.pointerId) drag = null;
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", clearKeys);
    el.addEventListener("pointerdown", pointerDown);
    el.addEventListener("pointermove", pointerMove);
    el.addEventListener("pointerup", pointerUp);
    el.addEventListener("pointercancel", pointerUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clearKeys);
      el.removeEventListener("pointerdown", pointerDown);
      el.removeEventListener("pointermove", pointerMove);
      el.removeEventListener("pointerup", pointerUp);
      el.removeEventListener("pointercancel", pointerUp);
      keys.clear();
    };
  }, [gl]);

  useFrame(({ camera }, delta) => {
    const { bounds, locations, solids } = sites[useTour.getState().site];
    const dt = Math.min(delta, 0.1); // cegah lompatan setelah tab tidak aktif
    const forward = (pressed("KeyW", "ArrowUp") ? 1 : 0) - (pressed("KeyS", "ArrowDown") ? 1 : 0);
    const side = (pressed("KeyD") ? 1 : 0) - (pressed("KeyA") ? 1 : 0);
    const turn = (pressed("ArrowLeft") ? 1 : 0) - (pressed("ArrowRight") ? 1 : 0);
    player.yaw += turn * TURN * dt;

    // Arah depan pada yaw 0 adalah -z (utara); kanan adalah +x.
    const sin = Math.sin(player.yaw);
    const cos = Math.cos(player.yaw);
    let x = player.x;
    let z = player.z;

    if (forward || side) {
      player.target = null;
      const step = ((pressed("ShiftLeft", "ShiftRight") ? RUN : WALK) * dt) / Math.hypot(forward, side);
      x += (-sin * forward + cos * side) * step;
      z += (-cos * forward - sin * side) * step;
    } else if (player.target) {
      const dx = player.target.x - x;
      const dz = player.target.z - z;
      const d = Math.hypot(dx, dz);
      if (d < 0.05) {
        player.target = null;
      } else {
        const step = Math.min(d, clamp(d * 2, 1.5, RUN) * dt); // melambat saat mendekati tujuan
        x += (dx / d) * step;
        z += (dz / d) * step;
      }
    }

    [x, z] = move(player, x, z, RADIUS, solids);
    x = clamp(x, bounds.minX + RADIUS, bounds.maxX - RADIUS);
    z = clamp(z, bounds.minZ + RADIUS, bounds.maxZ - RADIUS);
    if (player.target && Math.hypot(x - player.x, z - player.z) < 1e-4) player.target = null; // tertahan dinding
    player.x = x;
    player.z = z;

    const want = heightAt(x, z) + EYE;
    eyeY = Number.isNaN(eyeY) || Math.abs(want - eyeY) > 4 ? want : eyeY + (want - eyeY) * Math.min(1, dt * SETTLE); // >4 m = pindah lokasi
    camera.position.set(x, eyeY, z);
    camera.rotation.set(player.pitch, player.yaw, 0, "YXZ");

    let nearId: string | null = null;
    let nearest = campus.nearRadius;
    for (const l of locations) {
      const d = distanceTo(l, x, z);
      if (d < nearest) {
        nearest = d;
        nearId = l.id;
      }
    }
    if (nearId !== useTour.getState().nearId) useTour.setState({ nearId });
  });

  return null;
}
