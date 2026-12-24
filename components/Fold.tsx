"use client";

import { useState, type ReactNode } from "react";
import { PresenceContext } from "motion/react";
import * as m from "motion/react-m";
import Icon from "./Icon";

const shown = { visibility: "visible", height: "auto", opacity: 1 } as const;
const folded = { height: 0, opacity: 0, transitionEnd: { visibility: "hidden" } } as const;

/**
 * Isi yang membuka ke bawah. Selalu ada di HTML; tanpa JavaScript globals.css menampilkannya terbuka.
 *
 * Sebelum dibuka pertama kali isinya elemen biasa, supaya 61 baris di /prodi tidak ikut menyalakan mesin animasi.
 * `initial` menyimpan keadaan saat pertama dirender, bukan `false`: lipatan yang dibuka sebelum mesin siap (lewat alamat
 * #id atau klik yang cepat) tetap terbuka begitu mesinnya menyala. PresenceContext dikosongkan karena
 * `AnimatePresence initial={false}` di luar akan membatalkannya.
 */
export function Fold({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  const [first] = useState(open);
  const [used, setUsed] = useState(open);
  if (open && !used) setUsed(true);
  if (!used)
    return (
      <div id={id} data-fold="" className="overflow-hidden" style={{ height: 0, opacity: 0, visibility: "hidden" }}>
        {children}
      </div>
    );
  return (
    <PresenceContext value={null}>
      <m.div id={id} data-fold="" className="overflow-hidden" initial={first ? shown : folded} animate={open ? shown : folded} transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}>
        {children}
      </m.div>
    </PresenceContext>
  );
}

/** Tanda tambah yang berputar menjadi silang saat isinya terbuka. */
export function FoldMark({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full border border-current/20 transition-transform duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${open ? "rotate-135" : ""}`}>
      <Icon name="plus" />
    </span>
  );
}
