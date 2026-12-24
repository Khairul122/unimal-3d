"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";
import Maket from "./Maket";

export type Building = { id: string; badge: ReactNode; label: string; title: string; text: string; href: string };

/** Meja maket: pilih gedung di daftar, maketnya berganti dan bisa diputar. */
export default function Highlights({ buildings }: { buildings: Building[] }) {
  const [active, setActive] = useState(0);
  const current = buildings[active];

  return (
    <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <div className="relative -mx-4 aspect-4/3 sm:mx-0">
        <AnimatePresence initial={false}>
          <m.div
            key={current.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
            className="absolute inset-0"
          >
            <Maket id={current.id} name={current.title} />
          </m.div>
        </AnimatePresence>
      </div>

      <ul className="lg:mt-8">
        {buildings.map((b, i) => {
          const open = i === active;
          return (
            <m.li key={b.id} layout="position" layoutDependency={active} className="relative border-b border-line">
              {open && <m.span layoutId="gedung-aktif" aria-hidden="true" className="absolute inset-x-0 -bottom-px h-0.5 bg-accent" />}
              <h3>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`gedung-${b.id}`}
                  onClick={() => setActive(i)}
                  className={`flex w-full items-center gap-3 py-4 text-left font-medium text-balance transition-colors hover:text-ink ${open ? "text-ink" : "text-muted"}`}
                >
                  {b.badge}
                  {b.title}
                </button>
              </h3>
              <m.div id={`gedung-${b.id}`} hidden={!open} initial={false} animate={{ opacity: open ? 1 : 0 }} className="pb-6 pl-10">
                <p className="text-sm text-muted">{b.label}</p>
                <p className="mt-2 text-pretty text-muted">{b.text}</p>
                <Link href={b.href} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-medium text-accent underline-offset-4 hover:underline">
                  Lihat di tur 3D
                  <Icon name="arrow" />
                </Link>
              </m.div>
            </m.li>
          );
        })}
      </ul>
    </div>
  );
}
