"use client";

// Gerak yang mengikuti gulir, terpisah supaya peta dan tur tidak ikut mengunduhnya. `data-follow` mematikannya di globals.css untuk reduce motion.
import { useRef, type ReactNode } from "react";
import { useScroll, useTransform, type MotionValue } from "motion/react";
import * as m from "motion/react-m";

/** Kemajuan membaca, tepat di garis bawah header (tinggi 4rem). */
export function Progress() {
  const { scrollYProgress } = useScroll();
  return <m.span aria-hidden="true" style={{ scaleX: scrollYProgress }} className="fixed inset-x-0 top-16 z-30 h-0.5 origin-left bg-gold" />;
}

/** Bingkai yang melebar sampai ke tepi layar mengikuti gulir. */
export function Widen({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.2"] });
  const clipPath = useTransform(scrollYProgress, [0, 1], ["inset(4% 14% 0% 14% round 16px)", "inset(0% 0% 0% 0% round 0px)"]);
  return (
    <m.div ref={ref} className={className} style={{ clipPath }} data-follow="">
      {children}
    </m.div>
  );
}

/** Foto bergeser pelan di dalam bingkainya mengikuti gulir. */
export function Drift({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-7%", "7%"]);
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      <m.div className="absolute inset-x-0 -inset-y-[8%]" style={{ y }} data-follow="">
        {children}
      </m.div>
    </div>
  );
}

function Lit({ progress, from, to, children }: { progress: MotionValue<number>; from: number; to: number; children: string }) {
  // Mulai dari 0.4, bukan 0: kata yang belum menyala tetap lolos kontras 3:1 untuk teks besar di atas biru tua.
  const opacity = useTransform(progress, [from, to], [0.4, 1]);
  return (
    <m.span style={{ opacity }} data-follow="">
      {children}
    </m.span>
  );
}

/** Kutipan yang menyala kata demi kata seiring gulir. */
export function ReadAlong({ children, className }: { children: string; className?: string }) {
  const ref = useRef<HTMLQuoteElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "end 0.55"] });
  const words = children.split(" ");
  return (
    <blockquote ref={ref} className={className}>
      {words.map((w, i) => (
        <Lit key={i} progress={scrollYProgress} from={i / words.length} to={(i + 1) / words.length}>
          {i > 0 ? ` ${w}` : w}
        </Lit>
      ))}
    </blockquote>
  );
}
