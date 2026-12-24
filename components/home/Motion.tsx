"use client";

import { createContext, use, useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { LazyMotion, stagger, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { EASE, engine } from "../Motion";

const NOW = { duration: 0 };

const Shown = createContext<"wait" | "shown">("shown");
const Engine = createContext(engine);

let queue = engine;
const idle = () => new Promise<void>((done) => ("requestIdleCallback" in window ? requestIdleCallback(() => done(), { timeout: 1500 }) : setTimeout(done, 200)));

/**
 * Bagian halaman di bawah layar pertama. Mesin animasinya menyala bergiliran saat browser senggang; kalau semua bagian
 * menyala sekaligus, HP yang lambat tidak menanggapi sentuhan selama ratusan milidetik.
 */
export function Later({ children }: { children: ReactNode }) {
  const [turn] = useState(() => (queue = queue && queue.then((features) => idle().then(() => features))));
  return (
    <LazyMotion features={() => turn!} strict>
      <Engine value={turn}>{children}</Engine>
    </LazyMotion>
  );
}

export const group: Variants = { wait: {}, shown: { transition: { delayChildren: stagger(0.07) } } };
const rise: Variants = { wait: { opacity: 0, y: 28, transition: NOW }, shown: { opacity: 1, y: 0 } };
const draw: Variants = { wait: { scaleX: 0, transition: NOW }, shown: { scaleX: 1, transition: { duration: 1.2, ease: EASE } } };
const word: Variants = { wait: { y: "115%", transition: NOW }, shown: { y: "0%", transition: { duration: 1.1, ease: EASE } } };

/**
 * Isi `Rise`, `Words`, `Line`, `Unveil`, dan `Roll` di dalamnya masuk bertahap saat bagian ini tergulir ke layar. HTML
 * dari server selalu tampil: isi baru disembunyikan di browser selama masih di bawah layar dan mesin animasi sudah ada,
 * jadi halaman tetap terbaca tanpa JavaScript.
 */
export function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"wait" | "shown">("shown");
  const ready = use(Engine);
  useEffect(() => {
    let frame = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        } else if (entry.boundingClientRect.top > 0) setState("wait");
      },
      { rootMargin: "0px 0px -15% 0px" },
    );
    ready!.then(() => (frame = requestAnimationFrame(() => ref.current && io.observe(ref.current))));
    return () => {
      cancelAnimationFrame(frame);
      io.disconnect();
    };
  }, [ready]);
  return (
    <Shown value={state}>
      <m.div ref={ref} className={className} variants={group} initial={false} animate={state}>
        {children}
      </m.div>
    </Shown>
  );
}

export function Rise({ as = "div", children, className }: { as?: "div" | "li" | "ol" | "ul"; children: ReactNode; className?: string }) {
  const Tag = m[as];
  return (
    <Tag className={className} variants={rise} data-enter="">
      {children}
    </Tag>
  );
}

/** Garis yang tergambar dari kiri ke kanan. */
export function Line({ className = "" }: { className?: string }) {
  return <m.span aria-hidden="true" className={`block h-px origin-left ${className}`} variants={draw} data-enter="" />;
}

/** Judul yang naik kata demi kata dari balik garisnya. Tiap kata tetap teks biasa, jadi baris patah seperti lazimnya. */
export function Words({ children, className = "" }: { children: string; className?: string }) {
  return children.split(" ").map((w, i) => (
    <span key={i}>
      {i > 0 && " "}
      <span className={`-mb-[0.2em] inline-block overflow-hidden pb-[0.2em] align-top ${className}`}>
        <m.span className="inline-block" variants={word} data-enter="">
          {w}
        </m.span>
      </span>
    </span>
  ));
}

/** Foto yang terbuka dari bawah ke atas sambil mengecil ke ukuran aslinya. */
export function Unveil({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const wait = use(Shown) === "wait";
  const transition = wait ? NOW : { duration: 1.3, delay, ease: EASE };
  return (
    <m.div className={`overflow-hidden ${className}`} initial={false} animate={{ clipPath: wait ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 0% 0%)" }} transition={transition}>
      <m.div className="size-full" initial={false} animate={{ scale: wait ? 1.2 : 1 }} transition={transition}>
        {children}
      </m.div>
    </m.div>
  );
}

const digits = [...Array(10).keys()];

/** Angka yang berputar ke nilainya seperti penghitung mekanis. Pembaca layar mendapat angka utuh. */
export function Roll({ value }: { value: string }) {
  return (
    <>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex h-[1em] overflow-hidden leading-none">
        {[...value].map((d, i) => (
          <span key={i} className="relative">
            {/* Lebar kolom mengikuti angka akhirnya, jadi jarak antarangka sama dengan teks biasa. */}
            <span className="invisible">{d}</span>
            <m.span
              className="absolute inset-x-0 top-0 flex h-max flex-col items-center"
              variants={{
                wait: { y: "0%", opacity: 0, transition: NOW },
                shown: { y: `${-10 * Number(d)}%`, opacity: 1, transition: { duration: 1.8, delay: i * 0.12, ease: EASE, opacity: { duration: 0.3, delay: i * 0.12 } } },
              }}
            >
              {digits.map((n) => (
                <span key={n} className="h-[1em]">
                  {n}
                </span>
              ))}
            </m.span>
          </span>
        ))}
      </span>
    </>
  );
}

/** Kartu yang isinya (`HoverLine`, `HoverArrow`, `HoverPhoto`) bereaksi bersama saat ditunjuk. */
export function Hover({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div className={className} initial="rest" animate="rest" whileHover="hover">
      {children}
    </m.div>
  );
}

export function HoverLine({ className = "" }: { className?: string }) {
  return <m.span aria-hidden="true" className={`absolute origin-left bg-gold ${className}`} variants={{ rest: { scaleX: 0 }, hover: { scaleX: 1 } }} transition={{ duration: 0.6, ease: EASE }} />;
}

export function HoverArrow({ children }: { children: ReactNode }) {
  return (
    <m.span className="inline-block" variants={{ rest: { x: 0 }, hover: { x: 6 } }} transition={{ duration: 0.4, ease: EASE }}>
      {children}
    </m.span>
  );
}

export function HoverPhoto(props: ComponentProps<typeof m.img>) {
  return <m.img variants={{ rest: { scale: 1 }, hover: { scale: 1.05 } }} {...props} />;
}
