import type { Pt } from "../data/osm.ts";

// Titik (0, 0) dan skala meter per derajat sama dengan LAT0, LON0, KX, KZ di scripts/kampus.py.
const [LAT0, LNG0] = [5.204444, 97.063995];
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const KZ = 110574;

export const toLatLng = ([x, z]: Pt): Pt => [LAT0 - z / KZ, LNG0 + x / KX];
export const fromLatLng = (lat: number, lng: number): Pt => [(lng - LNG0) * KX, (LAT0 - lat) * KZ];
/** "5.204444,97.063995": lima angka desimal, kira-kira satu meter. */
export const latLngText = (p: Pt) => toLatLng(p).map((v) => v.toFixed(5)).join(",");

const maps = "https://www.google.com/maps";
export const googlePlace = (p: Pt) => `${maps}/search/?api=1&query=${latLngText(p)}`;
export const googleRoute = (p: Pt, from?: Pt) => `${maps}/dir/?api=1${from ? `&origin=${latLngText(from)}` : ""}&destination=${latLngText(p)}`;

export const meters = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1).replace(".", ",")} km`);

/** Perkiraan menit: jalan kaki 4,5 km/jam, kendaraan 20 km/jam. */
export const minutes = (m: number, mode: "jalan" | "kendaraan") => Math.max(1, Math.round(m / (mode === "jalan" ? 75 : 333)));
