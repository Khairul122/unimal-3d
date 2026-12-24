"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { animate as Animate } from "motion/react";
import { useInView, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";

const FRAMES = 48; // jumlah gambar satu putaran, sama dengan FRAMES di scripts/render-maket.py
const src = (id: string, i: number) => `/images/maket/${id}/${String(i).padStart(2, "0")}.webp`;

/** Maket gedung hasil render Blender yang bisa diputar dengan geseran, tombol panah, atau sentuhan. */
export default function Maket({ id, name }: { id: string; name: string }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const images = useRef<HTMLImageElement[]>([]);
  const animate = useRef<typeof Animate>(null);
  const turn = useMotionValue(0); // posisi putar dalam satuan gambar, tanpa batas
  const visible = useInView(box, { once: true, amount: 0.4 });
  const calm = useReducedMotion();
  const [ready, setReady] = useState(false);
  const [touched, setTouched] = useState(false);

  const show = useCallback((v: number) => {
    const i = ((Math.round(v) % FRAMES) + FRAMES) % FRAMES;
    const ctx = canvas.current?.getContext("2d");
    const img = images.current[i];
    if (!ctx || !img) return;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.drawImage(img, 0, 0);
    const deg = Math.round((i / FRAMES) * 360);
    box.current?.setAttribute("aria-valuenow", String(deg));
    box.current?.setAttribute("aria-valuetext", `${deg} derajat`);
  }, []);
  useMotionValueEvent(turn, "change", show);

  // Gambar putaran baru diunduh setelah maketnya terlihat; sebelum itu cukup satu gambar diam.
  useEffect(() => {
    if (!visible) return;
    let alive = true;
    const frames = Array.from({ length: FRAMES }, (_, i) => {
      const img = new Image();
      img.src = src(id, i);
      return new Promise<HTMLImageElement>((ok, fail) => {
        img.onload = () => ok(img);
        img.onerror = fail;
      });
    });
    Promise.all([import("./motion-features"), Promise.all(frames)]).then(
      ([motion, all]) => {
        if (!alive) return;
        animate.current = motion.animate;
        images.current = all;
        show(turn.get());
        setReady(true);
        // Putaran pembuka menunjukkan bahwa maket ini bisa diputar.
        if (!calm) motion.animate(turn, [-10, 0], { duration: 1.4, ease: [0.22, 1, 0.36, 1] });
      },
      () => {}, // gagal unduh: gambar diam tetap tampil
    );
    return () => {
      alive = false;
    };
  }, [visible, id, calm, show, turn]);

  return (
    <m.div
      ref={box}
      role="slider"
      tabIndex={0}
      aria-label={`Putar maket ${name}`}
      aria-valuemin={0}
      aria-valuemax={359}
      aria-valuenow={0}
      aria-valuetext="0 derajat"
      onPanStart={() => {
        turn.stop();
        setTouched(true);
      }}
      // Menggeser selebar maket = setengah putaran, dan muka maket mengikuti arah jari.
      onPan={(_, info) => turn.set(turn.get() - (info.delta.x / box.current!.clientWidth) * (FRAMES / 2))}
      onPanEnd={(_, info) => {
        const velocity = -(info.velocity.x / box.current!.clientWidth) * (FRAMES / 2);
        if (!calm) animate.current?.(turn, turn.get(), { type: "inertia", velocity, power: 0.3, timeConstant: 220 });
      }}
      onKeyDown={(e) => {
        const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        setTouched(true);
        animate.current?.(turn, Math.round(turn.get()) + dir * 2, { duration: calm ? 0 : 0.25 });
      }}
      className="absolute inset-0 cursor-grab touch-pan-y rounded-xl select-none active:cursor-grabbing"
    >
      {/* Bayangan di meja; alas maket bundar, jadi bayangannya tetap saat diputar */}
      <span aria-hidden="true" className="absolute inset-x-[4%] top-[52%] bottom-[2%] rounded-[50%] bg-radial from-ink/30 from-55% to-transparent to-70%" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
      <img src={src(id, 0)} alt={`Maket ${name}`} width={960} height={720} loading="lazy" draggable={false} className={`absolute inset-0 size-full ${ready ? "invisible" : ""}`} />
      <canvas ref={canvas} width={960} height={720} aria-hidden="true" className="absolute inset-0 size-full" />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 text-sm text-muted transition-opacity duration-200 ${ready && !touched ? "" : "opacity-0"}`}
      >
        <Icon name="rotate" />
        Geser untuk memutar
      </span>
    </m.div>
  );
}
