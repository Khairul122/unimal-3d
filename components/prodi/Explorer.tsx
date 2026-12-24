"use client";

import { useDeferredValue, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import Link from "next/link";
import { AnimatePresence, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { score } from "@/lib/search";
import type { Peringkat, Rincian } from "@/data/prodi";
import { Fold, FoldMark } from "../Fold";
import { Later, Line, Reveal, Rise, Roll } from "../home/Motion";
import Icon from "../Icon";
import { wrap } from "../section";
import Tabs from "../Tabs";

export type Row = Rincian & { id: string; name: string; jenjang: string; gedung: { name: string; href: string }[] };
export type Faculty = { slug: string; name: string; kampus: string; situs: string; peta: string; rows: Row[] };

const EASE = [0.16, 1, 0.3, 1] as const;

const glide = (): ScrollBehavior => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

/** Garis akreditasi dan daftar program studi; keduanya memakai saringan yang sama. */
export default function Explorer({ faculties, tiers, jenjang }: { faculties: Faculty[]; tiers: { name: Peringkat; note: string }[]; jenjang: string[] }) {
  const all = faculties.flatMap((f) => f.rows);
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("");
  const [tier, setTier] = useState<Peringkat | "">("");
  const [seen, setSeen] = useState(faculties[0].slug); // fakultas yang sedang terbaca
  // Baris terbuka: dari alamat (/prodi#informatika) sampai pengunjung memilih sendiri; alamat baru mengalahkan pilihan lama.
  const hash = useSyncExternalStore(onHash, () => window.location.hash.slice(1), () => "");
  const [picked, setPicked] = useState<{ id: string; hash: string } | null>(null);
  const open = picked?.hash === hash ? picked.id : hash;

  const list = useRef<HTMLDivElement>(null);
  const nav = useRef<HTMLUListElement>(null);
  const read = (slug: string) => {
    setSeen(slug);
    const link = nav.current!.querySelector<HTMLElement>(`[href="#${slug}"]`)!.parentElement!;
    nav.current!.scrollTo({ left: link.offsetLeft - 16, behavior: glide() }); // di HP deret fakultas ikut bergeser
  };
  const q = useDeferredValue(query);
  const keep = (f: Faculty, r: Row) =>
    (!level || r.jenjang === level) && (!tier || r.peringkat === tier) && (!q.trim() || score(q, r.name, [f.name, r.jenjang, r.tentang]) !== null);
  const groups = faculties.map((f) => ({ ...f, rows: f.rows.filter((r) => keep(f, r)) })).filter((f) => f.rows.length);
  const found = groups.reduce((n, f) => n + f.rows.length, 0);
  const filter = [q, level, tier].join();
  const filtered = Boolean(query || level || tier);

  // Daftar yang menyusut tidak boleh meninggalkan pengunjung di bawahnya.
  const toList = () => {
    if (list.current!.getBoundingClientRect().top < 0) list.current!.scrollIntoView();
  };
  const reset = () => {
    setQuery("");
    setLevel("");
    setTier("");
  };

  return (
    <>
      <Later>
        <Strip
          rows={tiers.flatMap((t) => all.filter((r) => r.peringkat === t.name))}
          tiers={tiers}
          tier={tier}
          onTier={(t) => {
            setTier(t === tier ? "" : t);
            if (t !== tier) list.current!.scrollIntoView({ behavior: glide() });
          }}
        />
      </Later>

      <Later>
        <section aria-label="Daftar program studi" className="py-16 lg:py-28">
          <div ref={list} className={`${wrap} grid scroll-mt-20 grid-cols-[minmax(0,1fr)] gap-x-16 gap-y-6 lg:grid-cols-[15rem_minmax(0,1fr)]`}>
            <aside className="contents lg:sticky lg:top-24 lg:block lg:self-start">
              <label className="relative block">
                <span className="sr-only">Cari program studi</span>
                <Icon name="search" className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    toList();
                  }}
                  placeholder="Cari program studi"
                  className="h-13 w-full rounded-lg border border-ink/25 bg-card pr-4 pl-12 placeholder:text-muted"
                />
              </label>
              <m.nav layoutRoot aria-label="Fakultas" className="z-10 max-lg:sticky max-lg:top-16 max-lg:-mx-4 max-lg:border-b max-lg:border-line max-lg:bg-surface lg:mt-8">
                <m.ul ref={nav} layoutScroll className="relative flex overflow-x-auto overscroll-x-contain text-sm [scrollbar-width:none] max-lg:px-2 lg:flex-col lg:border-l lg:border-line">
                  {faculties.map((f) => {
                    const count = groups.find((g) => g.slug === f.slug)?.rows.length ?? 0;
                    const on = seen === f.slug && count > 0;
                    return (
                      <li key={f.slug} className="relative shrink-0">
                        {on && <m.span layoutId="garis-fakultas" className="absolute bg-gold max-lg:inset-x-2 max-lg:bottom-0 max-lg:h-0.5 lg:inset-y-1 lg:-left-px lg:w-0.5" transition={{ duration: 0.5, ease: EASE }} />}
                        <a
                          href={`#${f.slug}`}
                          aria-disabled={!count || undefined}
                          aria-current={on || undefined}
                          className={`flex min-h-12 items-center justify-between gap-3 px-2 whitespace-nowrap transition-colors lg:py-2 lg:pl-5 lg:whitespace-normal ${on ? "font-medium text-ink" : count ? "text-muted hover:text-ink" : "pointer-events-none text-muted/60"}`}
                        >
                          <span className="lg:text-pretty">{f.name.replace("Fakultas ", "")}</span>
                          <span className="tabular-nums">{count}</span>
                        </a>
                      </li>
                    );
                  })}
                </m.ul>
              </m.nav>
            </aside>

            <div>
              <Tabs
                label="Jenjang"
                value={level}
                onChange={(v) => {
                  setLevel(v);
                  toList();
                }}
                tabs={["", ...jenjang].map((j) => ({ value: j, label: j || "Semua", count: all.filter((r) => !j || r.jenjang === j).length }))}
              />
              <div className="mt-4 flex min-h-11 flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                <p role="status">
                  {found} dari {all.length} program studi{tier && `, akreditasi ${tier}`}
                </p>
                <AnimatePresence initial={false}>
                  {filtered && (
                    <m.button key="hapus" type="button" onClick={reset} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.35 }} className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 font-medium text-accent">
                      <Icon name="close" />
                      Hapus saringan
                    </m.button>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence initial={false} mode="popLayout">
                {groups.map((f) => (
                  <m.section
                    key={f.slug}
                    id={f.slug}
                    aria-labelledby={`${f.slug}-judul`}
                    layout="position"
                    layoutDependency={filter}
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}
                    onViewportEnter={() => read(f.slug)}
                    viewport={{ margin: "-25% 0px -65% 0px" }}
                    transition={{ duration: 0.6, ease: EASE }}
                    className="scroll-mt-32 pt-10 target:shadow-none lg:scroll-mt-20"
                  >
                    <Reveal>
                      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pb-6">
                        <Rise>
                          <h2 id={`${f.slug}-judul`} className="font-display text-2xl tracking-[-0.02em] lg:text-3xl">
                            {f.name}
                          </h2>
                          <p className="mt-1 text-sm text-muted">
                            {f.kampus}, {f.rows.length} program studi
                          </p>
                        </Rise>
                        <Rise className="flex flex-wrap gap-x-6 text-sm font-medium text-accent">
                          <Jump href={f.peta}>Lihat gedung di tur 3D</Jump>
                          <Jump href={f.situs}>Situs fakultas</Jump>
                        </Rise>
                      </div>
                      <Line className="bg-ink/25" />
                    </Reveal>
                    <ul>
                      <AnimatePresence initial={false} mode="popLayout">
                        {f.rows.map((r) => (
                          <ProdiRow key={r.id} row={r} faculty={f} filter={filter} open={open === r.id} onToggle={() => setPicked({ id: open === r.id ? "" : r.id, hash })} />
                        ))}
                      </AnimatePresence>
                    </ul>
                  </m.section>
                ))}
              </AnimatePresence>

              {found === 0 && (
                <m.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-10 border-t border-ink/25 pt-10">
                  <p className="text-xl font-medium">Tidak ada program studi yang cocok</p>
                  <p className="mt-2 text-muted">Coba kata lain, misalnya bidang ilmunya, atau hapus saringannya.</p>
                </m.div>
              )}
            </div>
          </div>
        </section>
      </Later>
    </>
  );
}

function Jump({ href, children }: { href: string; children: string }) {
  const className = "inline-flex min-h-11 items-center gap-1.5 underline-offset-4 hover:underline";
  return href.startsWith("/") ? (
    <Link href={href} className={className}>
      {children}
      <Icon name="arrow" />
    </Link>
  ) : (
    <a href={href} className={className}>
      {children}
      <Icon name="external" />
    </a>
  );
}

function ProdiRow({ row: r, faculty: f, filter, open, onToggle }: { row: Row; faculty: Faculty; filter: string; open: boolean; onToggle: () => void }) {
  const quota = [r.snbp && `${r.snbp} kursi SNBP`, r.smmptn && `${r.smmptn} kursi SMMPTN Barat`].filter(Boolean).join(", ");
  const facts: [string, string][] = [
    ["Akreditasi", r.berlaku ? `${r.peringkat}, berlaku sampai ${r.berlaku}` : r.peringkat],
    ["Nomor SK", r.sk],
    ...(quota ? [["Daya tampung 2025", quota] as [string, string]] : []),
  ];
  return (
    <m.li
      id={r.id}
      layout="position"
      layoutDependency={filter}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.2 } }}
      transition={{ duration: 0.6, ease: EASE }}
      className="scroll-mt-36 border-b border-line target:shadow-none lg:scroll-mt-24"
    >
      <h3>
        <button type="button" aria-expanded={open} aria-controls={`${r.id}-rincian`} onClick={onToggle} className="group flex min-h-18 w-full cursor-pointer items-center gap-4 py-3 text-left focus-visible:-outline-offset-2">
          <span className={`grow text-lg font-medium text-pretty transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${open ? "translate-x-2" : "group-hover:translate-x-2"}`}>
            {r.name}
            <span className="mt-0.5 block text-sm font-normal text-muted sm:hidden">
              {r.jenjang}, {r.peringkat}
            </span>
          </span>
          <span className="w-18 shrink-0 text-sm text-muted max-sm:hidden">{r.jenjang}</span>
          <span className="flex w-28 shrink-0 items-center gap-2.5 text-sm max-sm:hidden">
            <span aria-hidden="true" className={`h-4 w-1 ${r.peringkat === "Unggul" ? "bg-gold" : "bg-ink/20"}`} />
            {r.peringkat}
          </span>
          <FoldMark open={open} />
        </button>
      </h3>
      <Fold open={open} id={`${r.id}-rincian`}>
        <div className="grid gap-x-10 gap-y-6 pt-2 pb-8 sm:pl-2 md:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-pretty text-muted">{r.tentang}</p>
            <ul className="mt-4 text-sm font-medium text-accent">
              {r.gedung.map((g) => (
                <li key={g.href}>
                  <Jump href={g.href}>{g.name}</Jump>
                </li>
              ))}
              <li>
                <Jump href={f.situs}>{`Situs ${f.name}`}</Jump>
              </li>
            </ul>
          </div>
          <dl className="text-sm">
            {facts.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[8.5rem_1fr] gap-4 border-t border-line py-3 first:border-t-0 first:pt-0">
                <dt className="text-muted">{label}</dt>
                <dd className="min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Fold>
    </m.li>
  );
}

const still: Variants = { wait: {}, shown: {} };
const grow: Variants = {
  wait: { scaleY: 0, transition: { duration: 0 } },
  shown: (i: number) => ({ scaleY: 1, transition: { duration: 1, delay: 0.15 + i * 0.014, ease: EASE } }),
};

/** Satu garis untuk satu program studi, diurutkan dari peringkat tertinggi. Emas hanya untuk Unggul. */
function Strip({ rows, tiers, tier, onTier }: { rows: Row[]; tiers: { name: Peringkat; note: string }[]; tier: Peringkat | ""; onTier: (t: Peringkat) => void }) {
  const [at, setAt] = useState<number | null>(null);
  const count = (t: Peringkat) => rows.filter((r) => r.peringkat === t).length;
  const columns = tiers.map((t) => `minmax(0, ${count(t.name)}fr)`).join(" ");
  const pct = at === null ? 0 : (at / (rows.length - 1)) * 100;
  return (
    <section aria-labelledby="akreditasi-judul" data-dark="" className="overflow-hidden bg-brand pt-10 pb-20 text-white lg:pt-16 lg:pb-28">
      <Reveal className={wrap}>
        <div className="flex flex-wrap items-end gap-x-8 gap-y-6">
          <p aria-hidden="true" className="font-display text-[clamp(5rem,3rem+8vw,10rem)] leading-none tracking-[-0.05em] text-gold">
            <Roll value={String(count("Unggul"))} />
          </p>
          <Rise className="max-w-xl pb-2">
            <h2 id="akreditasi-judul" className="font-display text-2xl leading-tight tracking-[-0.02em] lg:text-4xl">
              <span className="sr-only">{count("Unggul")} </span>dari {rows.length} program studi terakreditasi Unggul
            </h2>
            <p className="mt-3 text-pretty text-white/75">Akreditasi institusinya juga Unggul, berlaku 2025–2030</p>
          </Rise>
        </div>

        <div className="relative mt-12 lg:mt-16" style={{ "--kolom": columns } as CSSProperties}>
          {/* Nama program yang ditunjuk mengikuti garisnya tanpa pernah keluar dari tepi: kotak bergeser p% dari lebar deret, isinya mundur p% dari lebarnya sendiri. */}
          <div aria-hidden="true" className="relative h-14 text-sm">
            <AnimatePresence>
              {at !== null && (
                <m.div key="nama" className="absolute inset-0" initial={{ opacity: 0, x: `${pct}%` }} animate={{ opacity: 1, x: `${pct}%` }} exit={{ opacity: 0 }} transition={{ duration: 0.35, ease: EASE }}>
                  <m.p className="w-max" initial={{ x: `${-pct}%` }} animate={{ x: `${-pct}%` }} transition={{ duration: 0.35, ease: EASE }}>
                    <span className="block font-medium">{rows[at].name}</span>
                    <span className="block text-white/75">{rows[at].peringkat}</span>
                  </m.p>
                </m.div>
              )}
            </AnimatePresence>
          </div>
          <m.div variants={still} aria-hidden="true" onPointerLeave={() => setAt(null)} className="grid h-32 cursor-pointer grid-cols-(--kolom) gap-x-2 lg:h-44 lg:gap-x-4">
            {tiers.map((t) => {
              const from = rows.findIndex((r) => r.peringkat === t.name);
              return (
                <div key={t.name} className="flex" onClick={() => onTier(t.name)}>
                  {rows.slice(from, from + count(t.name)).map((r, k) => {
                    const i = from + k;
                    const near = at === null ? 0 : Math.max(0, 1 - Math.abs(at - i) / 5);
                    return (
                      <m.span key={r.id} custom={i} variants={grow} className="h-full grow basis-0 origin-bottom px-px lg:px-[3px]" onPointerEnter={(e) => e.pointerType === "mouse" && setAt(i)}>
                        <span
                          className={`block size-full origin-bottom transition-[transform,opacity] duration-450 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${t.name === "Unggul" ? "bg-gold" : "bg-white/50"}`}
                          style={{ transform: `scaleY(${0.7 + 0.3 * near})`, opacity: tier && tier !== t.name ? 0.35 : 1 }}
                        />
                      </m.span>
                    );
                  })}
                </div>
              );
            })}
          </m.div>
          <Line className="bg-white/25" />
          <Rise as="ul" className="gap-x-4 text-sm max-lg:divide-y max-lg:divide-white/15 lg:grid lg:grid-cols-(--kolom)">
            {tiers.map((t) => (
              <li key={t.name} className="min-w-0">
                <button type="button" aria-pressed={tier === t.name} onClick={() => onTier(t.name)} className="group flex min-h-12 w-full cursor-pointer items-center gap-3 text-left lg:block lg:pt-4">
                  <span className={`text-xl font-medium tabular-nums max-lg:w-9 lg:block lg:text-3xl ${t.name === "Unggul" ? "text-gold" : ""}`}>{count(t.name)}</span>
                  <span className="underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-current group-aria-pressed:decoration-gold">{t.name}</span>
                  <span className="ml-auto text-white/75 lg:hidden">{t.note}</span>
                </button>
              </li>
            ))}
          </Rise>
          <Rise className="mt-8 max-w-2xl text-sm text-pretty text-white/75">
            Pilih peringkat untuk menyaring daftar di bawah. Minimum berarti izin programnya baru terbit dan belum dinilai. Sumber:{" "}
            <a href="https://unimal.ac.id/layanan/dokumen/akreditasi" className="underline underline-offset-4 hover:text-white">
              daftar akreditasi Unimal
            </a>
            , 21 Desember 2026.
          </Rise>
        </div>
      </Reveal>
    </section>
  );
}
