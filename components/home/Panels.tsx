"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";

export type Panel = { id: string; badge: ReactNode; title: string; text: string; /** tanpa akhiran: ada `.webp` (1100w) dan `-kecil.webp` (640w) */ image: string; href: string };

const MLink = m.create(Link);

/** Fakultas sebagai panel foto. Di layar lebar panel yang ditunjuk melebar; di layar kecil berupa kartu yang digeser. */
export default function Panels({ panels }: { panels: Panel[] }) {
  const [active, setActive] = useState(0);
  return (
    <ul className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none] lg:h-140 lg:overflow-visible">
      {panels.map((p, i) => {
        const open = i === active;
        return (
          <m.li
            key={p.id}
            layout
            layoutDependency={active}
            onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
            onFocus={() => setActive(i)}
            style={{ borderRadius: 12 }}
            className={`relative aspect-3/4 w-[78vw] max-w-88 shrink-0 snap-start overflow-hidden bg-brand text-white lg:aspect-auto lg:w-auto lg:max-w-none lg:shrink lg:basis-0 ${open ? "lg:grow-6" : "lg:grow"}`}
          >
            <MLink href={p.href} data-dark="" initial="rest" animate="rest" whileHover="hover" className="absolute inset-0 rounded-xl focus-visible:-outline-offset-4">
              {/* Lebar foto tetap selebar panel terbuka, jadi panel hanya membuka potongannya tanpa meregangkan foto. */}
              <m.img
                layout
                layoutDependency={active}
                src={`${p.image}.webp`}
                srcSet={`${p.image}-kecil.webp 640w, ${p.image}.webp 1100w`}
                sizes="(width < 64rem) 78vw, 752px"
                alt=""
                width={1100}
                height={840}
                loading="lazy"
                className="absolute inset-0 size-full object-cover lg:right-auto lg:left-1/2 lg:-ml-94 lg:w-188 lg:max-w-none"
              />
              <m.span
                aria-hidden="true"
                className="absolute inset-0 bg-linear-to-t from-brand from-5% via-brand/70 via-40% to-transparent to-85%"
                layout
                layoutDependency={active}
              />
              {/* Kartu geser, dan panel yang sedang terbuka di layar lebar. */}
              <AnimatePresence initial={false}>
                {open && (
                  <m.span
                    key="terbuka"
                    layout="position"
                    layoutDependency={active}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1, transition: { delay: 0.2, duration: 0.6 } }}
                    exit={{ opacity: 0, transition: { duration: 0.15 } }}
                    className="absolute bottom-0 left-0 hidden w-xl max-w-[60vw] p-8 lg:block"
                  >
                    <Detail panel={p} />
                  </m.span>
                )}
              </AnimatePresence>
              <span className="absolute inset-x-0 bottom-0 block p-6 lg:hidden">
                <Detail panel={p} />
              </span>
              {!open && (
                <m.span layout="position" layoutDependency={active} className="absolute inset-x-0 bottom-0 hidden flex-col items-center gap-5 pb-8 lg:flex">
                  <span className="rotate-180 text-lg font-medium whitespace-nowrap [writing-mode:vertical-rl]">{p.title.replace("Fakultas ", "")}</span>
                  <span className="text-ink">{p.badge}</span>
                </m.span>
              )}
            </MLink>
          </m.li>
        );
      })}
    </ul>
  );
}

function Detail({ panel }: { panel: Panel }) {
  return (
    <>
      <span className="block w-max text-ink">{panel.badge}</span>
      <span className="mt-4 block text-2xl leading-tight font-medium tracking-[-0.02em] text-balance lg:text-4xl">{panel.title}</span>
      <span className="mt-3 block text-sm text-pretty text-white/80 lg:text-base">{panel.text}</span>
      <span className="mt-5 flex items-center gap-2 text-sm font-medium text-gold">
        Lihat program studi
        <m.span variants={{ rest: { x: 0 }, hover: { x: 6 } }}>
          <Icon name="arrow" />
        </m.span>
      </span>
    </>
  );
}
