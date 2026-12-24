"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as m from "motion/react-m";
import Action from "./home/Action";
import Icon from "./Icon";
import Logo from "./Logo";

const nav = [
  { href: "/", label: "Beranda" },
  { href: "/tour", label: "Tur kampus" },
  { href: "/peta", label: "Peta & fasilitas" },
  { href: "/prodi", label: "Program studi" },
  { href: "/berita", label: "Berita" },
  { href: "/kunjungan", label: "Kunjungan" },
];

// Halaman yang dibuka dengan sampul gelap (-mt-[65px]): header transparan di atasnya sampai digulir.
const covered = ["/", "/prodi", "/berita", "/kunjungan"];

const MENU = "menu-utama";

const onScroll = (cb: () => void) => {
  window.addEventListener("scroll", cb, { passive: true });
  return () => window.removeEventListener("scroll", cb);
};
const bar = "mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-x-6 px-4";

function Brand() {
  return (
    <Link href="/" className="flex items-center gap-3">
      <Logo />
      <span className="leading-tight">
        <span className="block text-xs">Universitas</span>
        <span className="block text-base font-medium">Malikussaleh</span>
      </span>
    </Link>
  );
}

// pmbUrl dikirim dari layout server: mengimpor data/campus di sini akan membawa seluruh data peta ke setiap halaman.
export default function Header({ pmbUrl }: { pmbUrl: string }) {
  const path = usePathname().replace(/(?<=.)\/$/, ""); // trailingSlash: "/peta/" → "/peta"
  const active = path.startsWith("/berita/") ? "/berita" : path; // halaman satu berita tetap menandai menu Berita
  const current = (href: string) => (href === path ? "page" : href === active ? "true" : undefined);
  const scrolled = useSyncExternalStore(onScroll, () => window.scrollY > 48, () => false);
  const [pointed, setPointed] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const over = covered.includes(active) && !scrolled;

  // Tinggi 4rem + garis 1px dipakai juga oleh /peta (--bar di components/map/MapApp.tsx) dan sampul (home/Cover.tsx).
  return (
    <m.header
      layoutRoot
      initial={false}
      animate={
        over
          ? { backgroundColor: "rgba(255, 255, 255, 0)", borderColor: "rgba(255, 255, 255, 0.2)", color: "#ffffff" }
          : { backgroundColor: "rgba(255, 255, 255, 1)", borderColor: "#dfe3da", color: "#14181f" }
      }
      transition={{ duration: 0.4 }}
      data-dark={over ? "" : undefined}
      className="sticky top-0 z-20 border-b"
    >
      <div className={bar}>
        <Brand />
        <nav aria-label="Utama" className="hidden lg:block">
          <ul className="flex text-sm" onPointerLeave={() => setPointed(null)}>
            {nav.map((item) => (
              <li key={item.href} className="relative">
                <Link
                  href={item.href}
                  aria-current={current(item.href)}
                  onPointerEnter={() => setPointed(item.href)}
                  onFocus={() => setPointed(item.href)}
                  onBlur={() => setPointed(null)}
                  className="block px-3 py-2 whitespace-nowrap aria-[current]:font-medium"
                >
                  {item.label}
                </Link>
                {/* Satu garis emas untuk seluruh menu: bergeser ke tautan yang ditunjuk, lalu pulang ke halaman aktif. */}
                {(pointed ?? active) === item.href && <m.span layoutId="garis-menu" className="absolute inset-x-3 bottom-0 h-0.5 bg-gold" transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }} />}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-2">
          <Action key={over ? "over" : "solid"} href={pmbUrl} tone={over ? "glass" : "navy"} icon="cap" className="min-h-10 px-4 text-sm max-sm:hidden">
            Info pendaftaran
          </Action>
          <button type="button" popoverTarget={MENU} aria-label="Menu" className="grid size-11 place-items-center rounded-lg lg:hidden">
            <Icon name="menu" className="size-[22px]" />
          </button>
        </div>
      </div>

      {/* Menu HP memakai popover bawaan browser: Esc menutupnya dan fokus kembali ke tombolnya tanpa kode tambahan. */}
      <m.nav
        id={MENU}
        popover="auto"
        aria-label="Menu"
        data-dark=""
        onToggle={(e) => setMenu(e.newState === "open")}
        onClick={(e) => (e.target as Element).closest("a") && e.currentTarget.hidePopover()}
        initial={false}
        animate={menu ? "open" : "closed"}
        variants={{ closed: { clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0 } }, open: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.7, delayChildren: 0.1, staggerChildren: 0.05 } } }}
        className="fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain border-0 bg-brand p-0 text-white lg:hidden"
      >
        <div className={`${bar} border-b border-white/15`}>
          <Brand />
          <button type="button" popoverTarget={MENU} popoverTargetAction="hide" aria-label="Tutup menu" className="grid size-11 place-items-center rounded-lg">
            <Icon name="close" className="size-[22px]" />
          </button>
        </div>
        <ul className="mx-auto max-w-6xl px-4 py-6">
          {nav.map((item) => (
            <m.li key={item.href} variants={{ closed: { opacity: 0, y: 32, transition: { duration: 0 } }, open: { opacity: 1, y: 0 } }} className="border-b border-white/15">
              <Link href={item.href} aria-current={current(item.href)} className="flex min-h-16 items-center justify-between text-2xl font-medium tracking-[-0.02em] aria-[current]:text-gold">
                {item.label}
                <Icon name="arrow" className="size-5 text-gold" />
              </Link>
            </m.li>
          ))}
          <m.li variants={{ closed: { opacity: 0, transition: { duration: 0 } }, open: { opacity: 1 } }} className="pt-8">
            <Action href={pmbUrl} tone="gold" icon="cap" className="w-full">
              Info pendaftaran
            </Action>
          </m.li>
        </ul>
      </m.nav>
    </m.header>
  );
}
