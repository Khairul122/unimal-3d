"use client";

import { useDeferredValue, useState } from "react";
import Link from "next/link";
import { AnimatePresence } from "motion/react";
import * as m from "motion/react-m";
import { score } from "@/lib/search";
import { Hover, HoverPhoto } from "../home/Motion";
import Icon from "../Icon";
import { stretch } from "../section";
import Tabs from "../Tabs";

export type Card = { slug: string; judul: string; ringkasan: string; iso: string; tanggal: string; rubrik: string; foto: string; kecil: string; alt: string };

const EASE = [0.16, 1, 0.3, 1] as const;

/** Semua berita dengan saringan rubrik dan pencarian. Kartu yang tersisa bergeser ke tempat barunya. */
export default function Archive({ cards, rubrik }: { cards: Card[]; rubrik: string[] }) {
  const [topic, setTopic] = useState("");
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query);
  const shown = cards.filter((c) => (!topic || c.rubrik === topic) && (!q.trim() || score(q, c.judul, [c.ringkasan, c.rubrik]) !== null));
  const filter = `${topic},${q}`;
  return (
    <div>
      <div className="flex flex-col gap-4">
        <Tabs label="Rubrik" value={topic} onChange={setTopic} tabs={["", ...rubrik].map((r) => ({ value: r, label: r || "Semua", count: r ? cards.filter((c) => c.rubrik === r).length : cards.length }))} />
        <label className="relative block">
          <span className="sr-only">Cari berita</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
          <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari berita" className="h-13 w-full rounded-lg border border-ink/25 bg-card pr-4 pl-12 placeholder:text-muted" />
        </label>
      </div>
      <p role="status" className="sr-only">
        {shown.length} berita
      </p>
      {/* Jumlah ganjil: berita pertama melebar dua kolom, jadi tidak ada kotak kosong di akhir. Di HP sisanya berupa daftar ringkas. */}
      <ul className="mt-10 grid grid-cols-[minmax(0,1fr)] gap-x-8 gap-y-6 sm:grid-cols-2 sm:gap-y-12">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map((c, i) => {
            const lead = i === 0 && shown.length % 2 === 1;
            const compact = i > 0 ? "max-sm:grid max-sm:grid-cols-[7rem_1fr] max-sm:items-center max-sm:gap-4" : "";
            return (
              <m.li
                key={c.slug}
                className={lead ? "sm:col-span-2" : ""}
                layout="position"
                layoutDependency={filter}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.2 } }}
                transition={{ duration: 0.6, ease: EASE }}
              >
                <Hover className={`relative ${compact}`}>
                  <div className="overflow-hidden rounded-xl bg-ink/5">
                    <HoverPhoto
                      src={lead ? c.foto : c.kecil}
                      alt={c.alt}
                      width={600}
                      height={400}
                      loading="lazy"
                      className={`w-full object-cover ${lead ? "aspect-3/2 sm:aspect-2/1 sm:object-[50%_35%]" : i ? "aspect-square sm:aspect-3/2" : "aspect-3/2"}`}
                    />
                  </div>
                  <div>
                    <p className={`text-sm text-muted ${i ? "sm:mt-4" : "mt-4"}`}>
                      {c.rubrik}, <time dateTime={c.iso}>{c.tanggal}</time>
                    </p>
                    <h3 className={`leading-snug font-medium text-balance ${lead ? "mt-2 text-xl tracking-[-0.02em] sm:text-3xl" : i ? "mt-1 sm:mt-2 sm:text-xl" : "mt-2 text-xl"}`}>
                      <Link href={`/berita/${c.slug}`} className={stretch}>
                        {c.judul}
                      </Link>
                    </h3>
                    <p className={`mt-2 max-w-xl text-sm text-pretty text-muted ${i ? "max-sm:hidden" : ""}`}>{c.ringkasan}</p>
                  </div>
                </Hover>
              </m.li>
            );
          })}
        </AnimatePresence>
      </ul>
      {shown.length === 0 && (
        <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="border-t border-ink/25 pt-10">
          <p className="text-xl font-medium">Tidak ada berita yang cocok</p>
          <button
            type="button"
            onClick={() => {
              setTopic("");
              setQuery("");
            }}
            className="mt-2 min-h-11 cursor-pointer font-medium text-accent underline underline-offset-4"
          >
            Tampilkan semua berita
          </button>
        </m.div>
      )}
    </div>
  );
}
