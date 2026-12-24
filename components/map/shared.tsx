import { useSyncExternalStore, type ReactNode } from "react";
import Icon from "../Icon";
import type { Box } from "@/data/campus";
import type { CampusId } from "@/data/kampus";
import type { Pt } from "@/data/osm";
import type { Spot } from "@/lib/map-url";

/** Satu kampus di peta. `map` = denah SVG dari server, `origin` = titik tengahnya. */
export type MapSite = { id: CampusId; name: string; short: string; bounds: Box; origin: Pt; map: ReactNode };

/** Data satu lokasi untuk peta, disiapkan di server supaya data kampus tidak ikut diunduh sebagai JavaScript. */
export type Place = {
  id: string;
  campus: CampusId;
  campusName: string;
  name: string;
  category: string;
  label: string; // nama kategori
  badge: ReactNode;
  description: string;
  hours?: string;
  access?: string;
  aliases: string[];
  prodi: { id: string; name: string }[];
  street: string;
  at: Pt; // tengah gedung, tempat pin berdiri
  door: Pt; // titik di jalan, tujuan rute
  height: number; // m
  image?: string;
};
export type Street = { name: string; at: Pt; campus: CampusId; campusName: string };
export type Me = { p: Pt; accuracy: number };

export const span = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Daftar teks di localStorage (tempat tersimpan, pencarian terakhir). */
const CHANGED = "peta-tersimpan";
const subscribe = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGED, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(CHANGED, cb);
  };
};
const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return ""; // penyimpanan diblokir browser: fitur ini diam saja
  }
};
export function useStored(key: string) {
  const text = useSyncExternalStore(subscribe, () => read(key), () => "");
  const set = (ids: string[]) => {
    try {
      localStorage.setItem(key, ids.join());
    } catch {}
    window.dispatchEvent(new Event(CHANGED));
  };
  return [text ? text.split(",") : [], set] as const;
}

export type Go = (spot: Spot) => void;

export const button =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-card px-3 text-sm font-medium text-ink transition-colors hover:border-ink";
export const primary =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent bg-accent px-3 text-sm font-medium text-accent-ink transition-[filter] hover:brightness-110";

export function BackBar({ onBack, children }: { onBack: () => void; children: ReactNode }) {
  return (
    <div className="flex items-center gap-1 border-b border-line px-2 py-1">
      <button type="button" onClick={onBack} aria-label="Kembali ke daftar" className="grid size-11 shrink-0 place-items-center rounded-lg transition-colors hover:bg-surface">
        <Icon name="left" className="size-5" />
      </button>
      {children}
    </div>
  );
}
