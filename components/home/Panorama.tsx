"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import * as m from "motion/react-m";
import data from "@/data/pin.json"; // posisi gedung di tiap frame video, dari scripts/render-maket.py
import Icon from "../Icon";
import Pin from "../Pin";

export type PanoramaPin = { id: string; name: string; badge: ReactNode; href: string };

// Potongan video di FilmCraft: tiap shot 115 frame, bertumpuk 14 frame (transisi), dan video dimulai setelah transisi pertama.
const FADE = 14;
const STEP = data.frames - FADE;
const SHOTS: Record<string, number[][] | undefined>[] = data.lebar;

// Video tidak berputar sendiri jika pengguna mengurangi gerak, menghemat data, atau memakai HP (berkasnya 3 MB).
const CALM = "(prefers-reduced-motion: reduce), (width < 40rem)";
const onCalm = (cb: () => void) => {
  const list = window.matchMedia(CALM);
  list.addEventListener("change", cb);
  return () => list.removeEventListener("change", cb);
};
const isCalm = () =>
  window.matchMedia(CALM).matches || ((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false);

/** Panorama kampus: video drone di atas model 3D, dengan pin yang mengikuti gedungnya. */
export default function Panorama({ pins, className = "" }: { pins: PanoramaPin[]; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const calm = useSyncExternalStore(onCalm, isCalm, () => null); // null di server: tombol dan video baru muncul di browser
  const [choice, setChoice] = useState<boolean | null>(null); // null = ikuti preferensi pengguna
  const [visible, setVisible] = useState(false);
  const [started, setStarted] = useState(false);
  const moving = choice ?? calm === false;

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (moving && visible) el.play().catch((e: Error) => e.name === "NotAllowedError" && setChoice(false)); // mis. mode hemat daya iOS
    else el.pause();
  }, [moving, visible, calm]);

  // Pin ditempel sebagai pecahan ukuran video. Bingkai video selalu utuh 16:9; yang terpotong kotak luarnya.
  useEffect(() => {
    if (!visible) return;
    let id = 0;
    const draw = () => {
      id = requestAnimationFrame(draw);
      const [outer, ul] = [box.current!, list.current!];
      const [w, h, W, H] = [outer.clientWidth, outer.clientHeight, ul.clientWidth, ul.clientHeight];
      const frame = (video.current?.currentTime ?? 0) * data.fps + FADE;
      const at = frame % STEP;
      const shot = SHOTS[Math.floor(frame / STEP) % SHOTS.length];
      const i = Math.floor(at / data.every);
      const t = at / data.every - i;
      pins.forEach((p, n) => {
        const el = ul.children[n] as HTMLElement;
        const [a, b] = [shot[p.id]?.[i], shot[p.id]?.[i + 1]];
        if (!a || !b) return void (el.dataset.off = "");
        const x = (a[0] + (b[0] - a[0]) * t) * W;
        const y = (a[1] + (b[1] - a[1]) * t) * H;
        el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
        const edge = (W - w) / 2 + el.offsetWidth / 2 + 8;
        const shown = at >= FADE && at < STEP - 4 && x > edge && x < W - edge && y > H - h + el.offsetHeight && y < H - 8;
        if (shown) delete el.dataset.off;
        else el.dataset.off = "";
      });
    };
    draw();
    return () => cancelAnimationFrame(id);
  }, [visible, pins]);

  return (
    <div ref={box} className={`relative h-[clamp(24rem,44vw,42rem)] overflow-hidden ${className}`}>
      <div className="absolute bottom-0 left-1/2 aspect-video w-[max(100%,60rem)] -translate-x-1/2">
        {/* eslint-disable-next-line @next/next/no-img-element -- static export */}
        <img src="/video/kampus.webp" alt="Model 3D Kampus Bukit Indah dilihat dari udara" width={1920} height={1080} loading="lazy" className="absolute inset-0 size-full" />
        {calm !== null && (
          <m.video
            initial={{ opacity: 0 }}
            animate={{ opacity: started ? 1 : 0 }}
            ref={video}
            src="/video/kampus.mp4"
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            onPlaying={() => setStarted(true)}
            className="absolute inset-0 size-full"
          />
        )}
      </div>
      {/* Pin hanya jalan pintas untuk mouse dan sentuhan; daftar lengkap lokasi dengan tautan yang sama ada di /peta. */}
      <ul ref={list} aria-hidden="true" className="pointer-events-none absolute bottom-0 left-1/2 aspect-video w-[max(100%,60rem)] -translate-x-1/2">
        {pins.map((p) => (
          <li
            key={p.id}
            data-off=""
            className="pointer-events-auto absolute top-0 left-0 flex flex-col items-center transition-[opacity,visibility] duration-200 data-off:invisible data-off:opacity-0"
          >
            <Link href={p.href} tabIndex={-1} className="group relative before:absolute before:-inset-1">
              <Pin badge={p.badge} className="transition-colors group-hover:bg-accent group-hover:text-accent-ink max-sm:[&>span:last-child]:hidden">
                {p.name}
              </Pin>
            </Link>
            <span className="h-6 w-px bg-ink/50" />
          </li>
        ))}
      </ul>
      {calm !== null && (
        <m.button
          whileTap={{ scale: 0.92 }}
          type="button"
          onClick={() => setChoice(!moving)}
          aria-label={moving ? "Hentikan video kampus" : "Putar video kampus"}
          className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-lg border border-line bg-card text-ink transition-colors hover:border-ink"
        >
          <Icon name={moving ? "pause" : "play"} />
        </m.button>
      )}
    </div>
  );
}
