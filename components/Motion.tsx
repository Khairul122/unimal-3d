"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { LazyMotion, MotionConfig } from "motion/react";
import * as m from "motion/react-m";

// Mesin animasi Framer Motion (paket `motion`) dipisah dari JavaScript awal, tetapi unduhannya dimulai bersama skrip
// halaman, tidak menunggu hidrasi, supaya judul di sampul tidak terlambat muncul.
export const engine = typeof window === "undefined" ? null : import("./home/motion-features").then((f) => f.domMax);

export const EASE = [0.16, 1, 0.3, 1] as const;

const onCalm = (cb: () => void) => {
  const query = window.matchMedia("(prefers-reduced-motion: reduce)");
  query.addEventListener("change", cb);
  return () => query.removeEventListener("change", cb);
};
const useCalm = () => useSyncExternalStore(onCalm, () => window.matchMedia("(prefers-reduced-motion: reduce)").matches, () => false);

let opened = false; // sudah lewat pemuatan pertama; perpindahan halaman sesudahnya dianimasikan

/**
 * Satu kurva dan satu durasi untuk semua gerak di situs. Dengan reduce motion, semua animasi langsung di posisi akhirnya;
 * gerak yang mengikuti gulir (`data-follow`) dimatikan di globals.css. Berkas ini ikut ke setiap halaman, jadi jangan
 * mengimpor useScroll di sini: pembaca gulir hanya untuk beranda (home/Scroll.tsx).
 */
export function Motion({ children }: { children: ReactNode }) {
  const calm = useCalm();
  useEffect(() => {
    opened = true;
  }, []);
  return (
    <LazyMotion features={() => engine!} strict>
      <MotionConfig reducedMotion="user" skipAnimations={calm} transition={{ duration: 0.9, ease: EASE }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Halaman baru memudar masuk sambil naik. Pemuatan pertama tidak dianimasikan: HTML-nya sudah tampil. */
export function PageEnter({ children }: { children: ReactNode }) {
  const [enter] = useState(() => opened);
  return (
    <m.div initial={enter && { opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}>
      {children}
    </m.div>
  );
}
