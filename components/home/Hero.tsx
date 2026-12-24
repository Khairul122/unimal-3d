"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { useAnimationFrame, useInView, useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import data from "@/data/pin.json"; // posisi gedung di tiap frame video, dari scripts/render-maket.py
import Icon from "../Icon";
import Pin from "../Pin";

export type HeroPin = { id: string; name: string; badge: ReactNode; href: string };

// Potongan video di FilmCraft: tiap shot 115 frame, bertumpuk 14 frame (transisi), dan video dimulai setelah transisi pertama.
const FADE = 14;
const STEP = data.frames - FADE;

const TALL = "(max-aspect-ratio: 1/1)";
const media = (query: string) =>
  [
    (cb: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", cb);
      return () => list.removeEventListener("change", cb);
    },
    () => window.matchMedia(query).matches,
  ] as const;
const [onTall, isTall] = media(TALL);
const [onCalm, isCalm] = media("(prefers-reduced-motion: reduce)");
const saveData = () => (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false;

/** Hero layar penuh: video drone di atas maket kampus, dengan langit kosong tempat judul berada. */
export default function Hero({ pins }: { pins: HeroPin[] }) {
  const section = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const visible = useInView(section);
  const tall = useSyncExternalStore(onTall, isTall, () => null); // null di server: video baru dimuat di browser
  const calm = useSyncExternalStore(onCalm, isCalm, () => false);
  const [paused, setPaused] = useState<boolean | null>(null); // null = ikuti preferensi gerak dan hemat data pengguna
  const [playing, setPlaying] = useState(false);
  const moving = tall !== null && !(paused ?? (calm || saveData()));

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    if (moving && visible) el.play().catch((e: Error) => e.name === "NotAllowedError" && setPaused(true)); // mis. mode hemat daya iOS
    else el.pause();
  }, [moving, visible, tall]);

  // Menempelkan pin ke gedungnya: pecahan posisi di video dipetakan ke layar mengikuti object-fit: cover.
  useAnimationFrame(() => {
    if (!visible || tall === null || !list.current || !section.current) return;
    const { clientWidth: w, clientHeight: h } = section.current;
    const [vw, vh] = tall ? [810, 1440] : [1920, 1080];
    const s = Math.max(w / vw, h / vh);
    const frame = (video.current?.currentTime ?? 0) * data.fps + FADE;
    const at = frame % STEP;
    const shots: Record<string, number[][] | undefined>[] = tall ? data.tegak : data.lebar;
    const shot = shots[Math.floor(frame / STEP) % shots.length];
    const i = Math.floor(at / data.every);
    const t = at / data.every - i;
    pins.forEach((p, n) => {
      const el = list.current!.children[n] as HTMLElement;
      const path = shot[p.id];
      const [a, b] = [path?.[i], path?.[i + 1]];
      if (!a || !b) return void (el.dataset.off = "");
      const x = (a[0] + (b[0] - a[0]) * t) * vw * s - (vw * s - w) / 2;
      const y = (a[1] + (b[1] - a[1]) * t) * vh * s - (vh * s - h) * (tall ? 0.6 : 0); // sama dengan object-position
      const half = el.offsetWidth / 2 + 8;
      el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -100%)`;
      const shown = at >= FADE && at < STEP - 4 && x > half && x < w - half && y < h - 8;
      if (shown) delete el.dataset.off;
      else el.dataset.off = "";
    });
  });

  // Saat digulir, adegan mengecil menjadi kartu, seperti maket yang diletakkan kembali ke meja.
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.9]);
  const borderRadius = useTransform(scrollYProgress, [0, 0.3], [0, 24]);
  const fade = useTransform(scrollYProgress, [0.1, 0.6], [1, 0]);

  const cover = "absolute inset-0 size-full object-cover object-top [@media(max-aspect-ratio:1/1)]:object-[50%_60%]";
  return (
    <section ref={section} className="relative isolate min-h-[max(100svh,40rem)]">
      <m.div style={calm ? undefined : { scale, borderRadius }} className="absolute inset-0 -z-10 origin-bottom overflow-hidden bg-sky">
        <picture>
          <source media={TALL} srcSet="/video/kampus-tegak.webp" />
          <img src="/video/kampus.webp" alt="Maket Kampus Bukit Indah dilihat dari udara" fetchPriority="high" className={cover} />
        </picture>
        {tall !== null && (
          <video
            ref={video}
            key={String(tall)}
            src={tall ? "/video/kampus-tegak.mp4" : "/video/kampus.mp4"}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden="true"
            onPlaying={() => setPlaying(true)}
            className={`${cover} transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
          />
        )}
        {/* Pin hanya jalan pintas untuk mouse dan sentuhan; tautan yang sama ada di bagian bawah halaman. */}
        <ul ref={list} aria-hidden="true">
          {pins.map((p) => (
            <li key={p.id} data-off="" className="absolute top-0 left-0 flex flex-col items-center transition-[opacity,visibility] duration-200 data-off:invisible data-off:opacity-0">
              <Link href={p.href} tabIndex={-1} className="group relative before:absolute before:-inset-1">
                <Pin badge={p.badge} className="transition-colors group-hover:bg-accent group-hover:text-accent-ink max-sm:[&>span:last-child]:hidden">
                  {p.name}
                </Pin>
              </Link>
              <span className="h-6 w-px bg-ink/50" />
            </li>
          ))}
        </ul>
      </m.div>

      <m.div style={calm ? undefined : { opacity: fade }} className="pointer-events-none mx-auto max-w-6xl px-4 pt-[clamp(6rem,16svh,10rem)] *:pointer-events-auto">
        {/* Judul langsung tampil tanpa animasi: teks yang mulai dari transparan tidak dihitung sebagai LCP. */}
        <h1 className="max-w-5xl font-display text-[clamp(1.625rem,min(9.6vw-3px,8svh),3.5rem)] leading-[1.08] sm:tracking-[-0.02em]">
          Keliling Kampus Bukit Indah sebelum Anda sampai di Lhokseumawe
        </h1>
        <p style={{ "--i": 0 } as CSSProperties} className="rise mt-4 max-w-xl text-pretty sm:mt-6 sm:text-lg">
          Berjalan kaki di antara rektorat, perpustakaan, mushala, dan gedung fakultas dalam 3D, langsung di browser
        </p>
        <div style={{ "--i": 1 } as CSSProperties} className="rise mt-6 flex flex-wrap gap-2 sm:mt-8 sm:gap-3">
          <Link href="/tour" className="btn grow justify-center bg-accent text-accent-ink hover:brightness-110 sm:grow-0">
            Mulai tur 3D
            <Icon name="arrow" />
          </Link>
          <Link href="/peta" className="btn grow justify-center border border-line bg-card hover:border-ink sm:grow-0">
            Lihat peta kampus
          </Link>
        </div>
      </m.div>

      {tall !== null && (
        <button
          type="button"
          onClick={() => setPaused(moving)}
          aria-label={moving ? "Hentikan video kampus" : "Putar video kampus"}
          className="absolute right-4 bottom-4 grid size-11 place-items-center rounded-lg border border-line bg-card/90 text-ink transition-colors hover:border-ink"
        >
          <Icon name={moving ? "pause" : "play"} />
        </button>
      )}
    </section>
  );
}
