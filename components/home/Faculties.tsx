"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Pin from "../Pin";

/** `at` = titik tengah gedung sebagai pecahan lebar dan tinggi denah. */
export type Faculty = { slug: string; name: string; prodi: string; building?: { id: string; badge: ReactNode; href: string; at: [number, number] } };

const ZOOM = 2.4;
const offset = (at: number) => `${100 * Math.min(0, Math.max(1 - ZOOM, 0.5 - at * ZOOM))}%`; // tengahkan tanpa melewati tepi denah

/** Daftar fakultas di samping denah kampus; fakultas yang ditunjuk disorot dan didekati di denah. */
export default function Faculties({ groups, map }: { groups: { title: string; items: Faculty[] }[]; map: ReactNode }) {
  const [active, setActive] = useState(groups[0].items[0]);
  const frame = useRef<HTMLDivElement>(null);
  const { building } = active;

  // Denah dirender di server (datanya tidak ikut ke bundle browser), jadi sorotannya dipasang lewat atribut; gaya di globals.css.
  useEffect(() => {
    const el = building && frame.current?.querySelector(`[data-id="${building.id}"]`);
    el?.setAttribute("data-on", "");
    return () => el?.removeAttribute("data-on");
  }, [building]);

  return (
    <div className="mt-12 gap-16 lg:grid lg:grid-cols-[1fr_24rem]">
      <div className="space-y-12">
        {groups.map((g) => (
          <div key={g.title}>
            <h3 className="text-sm text-muted">{g.title}</h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {g.items.map((f) => (
                <li
                  key={f.slug}
                  onPointerEnter={() => setActive(f)}
                  onFocus={() => setActive(f)}
                  className={`grid gap-x-8 gap-y-2 py-5 transition-colors sm:grid-cols-[1fr_9.5rem] ${f === active ? "lg:bg-surface" : ""}`}
                >
                  <div>
                    <Link href={`/prodi#${f.slug}`} className="font-medium text-balance underline-offset-4 hover:underline">
                      {f.name}
                    </Link>
                    <p className="mt-1 text-pretty text-muted">{f.prodi}</p>
                  </div>
                  {f.building && (
                    <Link
                      href={f.building.href}
                      aria-label={`Lihat ${f.name} di tur 3D`}
                      className="flex min-h-11 items-center gap-2 self-start text-sm font-medium text-accent underline-offset-4 hover:underline sm:min-h-0"
                    >
                      {f.building.badge}
                      Lihat di tur 3D
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {/* Pendamping visual daftar di kiri; denah lengkap yang bisa diklik ada di /peta. */}
      <div aria-hidden="true" inert className="hidden lg:block">
        <div ref={frame} className="sticky top-24 overflow-hidden rounded-xl">
          <m.div
            initial={false}
            animate={building ? { scale: ZOOM, x: offset(building.at[0]), y: offset(building.at[1]) } : { scale: 1, x: "0%", y: "0%" }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="origin-top-left"
          >
            {map}
          </m.div>
          <AnimatePresence initial={false}>
            <m.div key={active.slug} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} className="absolute bottom-4 left-4">
              <Pin badge={building?.badge} className={building ? "" : "py-2 pl-3"}>
                {building ? active.name : "Belum ada di tur 3D"}
              </Pin>
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
