"use client";

import { useRef, type ReactNode } from "react";
import { useScroll, useTransform } from "motion/react";
import * as m from "motion/react-m";
import { group } from "./Motion";

/**
 * Sampul: foto di belakang header (header 65px transparan di atasnya, lihat Header.tsx). Selayar penuh di beranda, lebih
 * pendek (`compact`) di halaman lain.
 * Saat dibuka foto mengendap ke ukurannya dan teks naik bertahap; saat digulir foto tertinggal dan teks memudar.
 * Teksnya menunggu JavaScript; `.cover [data-enter]` di globals.css menampilkannya jika JavaScript tidak ada atau gagal.
 */
export default function Cover({ photo, compact, children }: { photo: ReactNode; compact?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const photoY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  // Sampul penuh dihitung dari tepi bawah: di HP ia lebih tinggi dari layar, teksnya baru memudar setelah semuanya terbaca.
  const { scrollYProgress: leaving } = useScroll({ target: ref, offset: compact ? ["start start", "end start"] : ["end end", "end start"] });
  const textY = useTransform(leaving, [0, 1], [0, -90]);
  const opacity = useTransform(leaving, [0.45, 1], [1, 0]);
  return (
    <section ref={ref} data-dark="" className={`cover relative isolate -mt-[65px] flex flex-col justify-end overflow-hidden bg-brand text-white ${compact ? "min-h-[80svh]" : "min-h-svh"}`}>
      <m.div className="absolute inset-x-0 top-0 -z-10 h-[62svh] overflow-hidden lg:h-full" style={{ y: photoY }} data-follow="">
        <m.div className="size-full" initial={{ scale: 1.14 }} animate={{ scale: 1 }} transition={{ duration: 2.6, ease: [0.16, 1, 0.3, 1] }}>
          {photo}
        </m.div>
        {/* Tirai biru tua: menggelapkan tempat header dan judul, membiarkan gedungnya terang. */}
        <div className="absolute inset-0 bg-linear-to-b from-brand/70 via-brand/5 via-30% to-brand lg:from-brand/60 lg:to-brand/90" />
        <div className="absolute inset-0 hidden bg-linear-to-r from-brand/95 via-brand/60 via-40% to-transparent to-65% lg:block" />
      </m.div>
      <m.div style={{ y: textY, opacity }} data-follow="">
        <m.div variants={group} initial="wait" animate="shown">
          {children}
        </m.div>
      </m.div>
    </section>
  );
}
