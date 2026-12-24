"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, type Variants } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";

export type Slide = { slug: string; judul: string; ringkasan: string; tanggal: string; rubrik: string; foto: string; kecil: string; alt: string };

const EASE = [0.16, 1, 0.3, 1] as const;

// `d` = arah: 1 maju (foto baru membuka dari kanan), -1 mundur.
const photo: Variants = {
  masuk: (d: number) => ({ clipPath: d > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)", zIndex: 1 }),
  tampil: { clipPath: "inset(0% 0% 0% 0%)", zIndex: 1 },
  keluar: (d: number) => ({ x: d > 0 ? "-12%" : "12%", zIndex: 0 }),
};
const inner: Variants = {
  masuk: (d: number) => ({ scale: 1.15, x: d > 0 ? "8%" : "-8%" }),
  tampil: { scale: 1, x: "0%" },
  keluar: {},
};
const text: Variants = {
  masuk: { opacity: 0, y: 24 },
  tampil: { opacity: 1, y: 0, transition: { duration: 0.8, ease: EASE, delay: 0.15 } },
  keluar: { opacity: 0, y: -12, transition: { duration: 0.2 } },
};

/** Sorotan berita: digeser dengan jari atau tombol. Tidak pernah berganti sendiri, jadi pembaca memegang temponya. */
export default function Spotlight({ slides }: { slides: Slide[] }) {
  const [[at, dir], setAt] = useState([0, 1]);
  const go = (to: number) => setAt([(to + slides.length) % slides.length, to >= at ? 1 : -1]);
  const s = slides[at];
  return (
    <div role="group" aria-roledescription="korsel" aria-label="Berita sorotan" className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.45fr_1fr]">
      <m.div
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.12}
        dragSnapToOrigin
        onDragEnd={(_, info) => Math.abs(info.offset.x) + Math.abs(info.velocity.x) / 5 > 70 && go(at + (info.offset.x < 0 ? 1 : -1))}
        className="relative aspect-3/2 cursor-grab touch-pan-y overflow-hidden rounded-xl bg-white/10 active:cursor-grabbing"
      >
        <AnimatePresence initial={false} custom={dir}>
          <m.div key={s.slug} className="absolute inset-0 overflow-hidden" custom={dir} variants={photo} initial="masuk" animate="tampil" exit="keluar" transition={{ duration: 1, ease: EASE }}>
            <m.img custom={dir} variants={inner} transition={{ duration: 1.3, ease: EASE }} src={s.foto} srcSet={`${s.kecil} 600w, ${s.foto} 1200w`} sizes="(width < 64rem) 100vw, 660px" alt={s.alt} width={1200} height={800} fetchPriority={at === 0 ? "high" : undefined} draggable={false} className="size-full object-cover" />
          </m.div>
        </AnimatePresence>
      </m.div>

      <div className="flex flex-col lg:min-h-96">
        {/* Tinggi tetap di layar lebar, supaya tombol tidak melompat saat panjang judul berganti. */}
        <div aria-live="polite" className="grow max-lg:min-h-64">
          <AnimatePresence initial={false} mode="wait">
            <m.div key={s.slug} variants={text} initial="masuk" animate="tampil" exit="keluar">
              <p className="text-sm text-white/75">
                {s.rubrik}, {s.tanggal}
              </p>
              <h2 className="mt-3 font-display text-[clamp(1.5rem,1.1rem+1.6vw,2.5rem)] leading-[1.15] tracking-[-0.025em]">
                <Link href={`/berita/${s.slug}`} className="underline decoration-transparent decoration-2 underline-offset-6 transition-colors hover:decoration-gold">
                  {s.judul}
                </Link>
              </h2>
              <p className="mt-4 text-pretty text-white/80">{s.ringkasan}</p>
            </m.div>
          </AnimatePresence>
        </div>
        <div className="mt-6 flex items-center gap-3">
          <Arrow label="Berita sebelumnya" icon="left" onClick={() => go(at - 1)} />
          <Arrow label="Berita berikutnya" icon="right" onClick={() => go(at + 1)} />
          <div className="ml-3 flex grow">
            {slides.map((x, i) => (
              <button key={x.slug} type="button" aria-label={`Sorotan ${i + 1}: ${x.judul}`} aria-current={i === at || undefined} onClick={() => go(i)} className="group relative flex h-11 grow cursor-pointer items-center">
                <span className="h-px w-full bg-white/30 transition-colors group-hover:bg-white" />
                {i === at && <m.span layoutId="garis-sorotan" className="absolute inset-x-0 top-1/2 -mt-px h-0.5 bg-gold" transition={{ duration: 0.6, ease: EASE }} />}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Arrow({ label, icon, onClick }: { label: string; icon: "left" | "right"; onClick: () => void }) {
  return (
    <m.button type="button" aria-label={label} onClick={onClick} initial="rest" animate="rest" whileHover="hover" whileTap={{ scale: 0.92 }} variants={{ rest: { backgroundColor: "rgba(255, 255, 255, 0)", color: "#ffffff" }, hover: { backgroundColor: "rgba(255, 255, 255, 1)", color: "#0c1a36" } }} transition={{ duration: 0.35 }} className="grid size-12 cursor-pointer place-items-center rounded-full border border-white/50">
      <Icon name={icon} className="size-5" />
    </m.button>
  );
}
