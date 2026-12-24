"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import Icon from "../Icon";
import Pin from "../Pin";

export type Story = { id: string; badge: ReactNode; title: string; text: string; image: string; href: string };

/**
 * Galeri tempat. Di layar lebar panel yang ditunjuk melebar dan menampilkan keterangannya; di layar kecil menjadi
 * deretan kartu yang digeser (scroll-snap bawaan browser).
 */
export default function Stories({ stories, children }: { stories: Story[]; children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  // Geser satu kartu (lebar kartu + jarak), bukan selebar layar, supaya selalu berhenti pas di titik snap.
  const slide = (dir: number) => {
    const el = list.current!;
    const [a, b] = el.children as HTMLCollectionOf<HTMLElement>;
    el.scrollBy({ left: dir * (b.offsetLeft - a.offsetLeft) });
  };
  const arrow = "grid size-11 touch-manipulation place-items-center rounded-full border border-line bg-card text-ink transition-colors hover:border-ink";

  return (
    <div>
      <div className="flex items-end justify-between gap-6">
        <div>{children}</div>
        <div className="flex shrink-0 gap-2 lg:hidden">
          <button type="button" onClick={() => slide(-1)} aria-label="Geser ke kiri" className={arrow}>
            <Icon name="left" />
          </button>
          <button type="button" onClick={() => slide(1)} aria-label="Geser ke kanan" className={arrow}>
            <Icon name="right" />
          </button>
        </div>
      </div>
      <ul
        ref={list}
        className="mt-8 flex touch-manipulation snap-x snap-mandatory gap-5 overflow-x-auto overscroll-x-contain pb-4 [scrollbar-width:thin] motion-safe:scroll-smooth lg:h-120 lg:gap-3 lg:overflow-visible lg:pb-0"
      >
        {stories.map((s, i) => {
          const open = i === active;
          return (
            <m.li
              key={s.id}
              layout
              layoutDependency={active}
              onPointerEnter={(e) => e.pointerType === "mouse" && setActive(i)}
              onFocus={() => setActive(i)}
              style={{ borderRadius: 12 }}
              className={`w-64 shrink-0 snap-start sm:w-72 lg:relative lg:w-auto lg:shrink lg:basis-0 lg:overflow-hidden ${open ? "lg:grow-6" : "lg:grow"}`}
            >
              <Link href={s.href} aria-label={`${s.title}, lihat di tur 3D`} className="group block lg:absolute lg:inset-0">
                {/* Lebar gambar tetap selebar panel terbuka, jadi panel hanya membuka potongannya tanpa meregangkan gambar. */}
                <m.img
                  layout
                  layoutDependency={active}
                  src={s.image}
                  alt=""
                  width={1080}
                  height={1080}
                  loading="lazy"
                  style={{ borderRadius: 12 }}
                  className="aspect-4/5 w-full object-cover lg:absolute lg:inset-y-0 lg:left-1/2 lg:-ml-68 lg:aspect-auto lg:h-full lg:w-136 lg:max-w-none"
                />
                <span className="mt-3 flex items-center gap-2 lg:hidden">
                  {s.badge}
                  <span className="font-medium underline-offset-4 group-hover:underline">{s.title}</span>
                </span>
                <m.span layout="position" layoutDependency={active} className="absolute bottom-4 left-4 hidden lg:block">
                  <AnimatePresence initial={false}>
                    {open && (
                      <m.span
                        key="keterangan"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="flex w-88 gap-3 rounded-lg bg-card p-3 text-sm text-ink shadow-sm"
                      >
                        {s.badge}
                        <span>
                          <span className="block text-base font-medium underline-offset-4 group-hover:underline">{s.title}</span>
                          <span className="mt-1 block text-pretty text-muted">{s.text}</span>
                        </span>
                      </m.span>
                    )}
                  </AnimatePresence>
                  {!open && <Pin badge={s.badge} />}
                </m.span>
              </Link>
            </m.li>
          );
        })}
      </ul>
    </div>
  );
}
