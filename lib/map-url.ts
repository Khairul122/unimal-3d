import type { CampusId } from "../data/kampus.ts";
import type { Pt } from "../data/osm.ts";
import { fromLatLng, latLngText } from "./geo.ts";

// Isi peta mengikuti alamat halaman, jadi tombol kembali, tautan yang dibagikan, dan penanda buku bekerja:
//   /peta/#rektorat   /peta/#kategori-ibadah   /peta/?titik=5.2,97.06   /peta/?dari=saya&ke=rektorat
//   /peta/?kampus=reuleut   /peta/?kampus=reuleut#kategori-ibadah

/** "saya" tidak memuat koordinat, supaya membagikan rute tidak ikut membagikan posisi pengirim. */
export type Spot = "saya" | { id: string } | { p: Pt };
/** `campus` hanya ditulis untuk Reuleut; tempat dan titik sudah menentukan kampusnya sendiri. */
export type Page =
  | { view: "daftar"; category?: string; campus?: CampusId }
  | { view: "tempat"; id: string }
  | { view: "titik"; p: Pt }
  | { view: "rute"; from?: Spot; to?: Spot; campus?: CampusId };

function spot(text: string | null): Spot | undefined {
  if (!text) return undefined;
  if (text === "saya") return "saya";
  const at = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(text);
  return at ? { p: fromLatLng(+at[1], +at[2]) } : { id: text };
}
const text = (s: Spot) => (s === "saya" ? s : "id" in s ? s.id : latLngText(s.p));

export function parsePage(href: string): Page {
  const { searchParams: q, hash } = new URL(href, "http://x");
  const campus: CampusId = q.get("kampus") === "reuleut" ? "reuleut" : "bukit-indah";
  if (q.has("dari") || q.has("ke")) return { view: "rute", from: spot(q.get("dari")), to: spot(q.get("ke")), campus };
  const point = spot(q.get("titik"));
  if (typeof point === "object" && "p" in point) return { view: "titik", p: point.p };
  const id = hash.slice(1);
  if (id.startsWith("kategori-")) return { view: "daftar", category: id.slice(9), campus };
  return id ? { view: "tempat", id } : { view: "daftar", campus };
}

/** Bagian alamat setelah /peta/. */
export function pageUrl(p: Page) {
  if (p.view === "tempat") return `#${p.id}`;
  if (p.view === "titik") return `?titik=${latLngText(p.p)}`;
  const reuleut = p.campus === "reuleut";
  if (p.view === "rute") return `?dari=${p.from ? text(p.from) : ""}&ke=${p.to ? text(p.to) : ""}${reuleut ? "&kampus=reuleut" : ""}`;
  return (reuleut ? "?kampus=reuleut" : "") + (p.category ? `#kategori-${p.category}` : "");
}
