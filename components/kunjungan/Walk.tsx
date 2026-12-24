"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import * as m from "motion/react-m";
import Icon from "../Icon";

export type Stop = { id: string; nomor: number; badge: ReactNode; name: string; text: string; href: string; at: [number, number]; leg: string; done: number };

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Rute jalan kaki: denah tetap di layar selama daftar perhentian digulir, garisnya memanjang sampai perhentian yang
 * sedang dibaca. Denahnya dibuat di server (Map2D) supaya data peta tidak ikut ke browser.
 */
export default function Walk({ map, viewBox, path, stops }: { map: ReactNode; viewBox: string; path: string; stops: Stop[] }) {
  const [at, setAt] = useState(0);
  const stop = stops[at];
  return (
    <div className="grid gap-x-16 lg:grid-cols-[1.1fr_1fr]">
      <div className="z-10 max-lg:sticky max-lg:top-[65px] max-lg:-mx-4 lg:sticky lg:top-24 lg:self-start">
        <div className="relative h-[40svh] overflow-hidden bg-map-ground lg:h-[calc(100svh-8rem)] lg:rounded-xl">
          {map}
          <svg viewBox={viewBox} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full">
            <path d={path} fill="none" strokeWidth={5} strokeLinejoin="round" className="stroke-brand/25" />
            <m.path d={path} fill="none" strokeWidth={8} strokeLinejoin="round" strokeLinecap="round" className="stroke-brand" initial={false} animate={{ pathLength: stop.done }} transition={{ duration: 1.1, ease: EASE }} />
            <m.g initial={false} animate={{ x: stop.at[0], y: stop.at[1] }} transition={{ duration: 1.1, ease: EASE }}>
              <circle r={30} className="fill-gold" />
              <circle r={30} fill="none" strokeWidth={5} className="stroke-brand" />
              <text dy="0.35em" textAnchor="middle" fontSize={30} fontWeight={600} className="fill-brand">
                {stop.nomor}
              </text>
            </m.g>
          </svg>
        </div>
      </div>
      <ol className="lg:py-[12svh]">
        {stops.map((s, i) => (
          <m.li key={s.id} onViewportEnter={() => setAt(i)} viewport={{ margin: "-62% 0px -34% 0px" }} onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)} className="relative border-l border-line py-8 pl-8 lg:py-10">
            {i === at && <m.span layoutId="garis-perhentian" className="absolute inset-y-0 -left-px w-0.5 bg-gold" transition={{ duration: 0.6, ease: EASE }} />}
            <p className="flex items-center gap-3 text-sm text-muted">
              {s.badge}
              {s.leg}
            </p>
            <h3 className="mt-4 text-xl font-medium tracking-[-0.01em] text-balance lg:text-2xl">{s.name}</h3>
            <p className="mt-2 max-w-md text-pretty text-muted">{s.text}</p>
            <Link href={s.href} className="mt-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-accent underline-offset-4 hover:underline">
              Lihat di tur 3D
              <Icon name="arrow" />
            </Link>
          </m.li>
        ))}
      </ol>
    </div>
  );
}
